const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const SAFE_HTTP_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const VALID_SAME_SITE_VALUES = new Set(["lax", "strict", "none"]);
const VALID_TRUST_PROXY_PRESETS = new Set(["loopback", "linklocal", "uniquelocal"]);

/**
 * Parses `TRUST_PROXY` safely without ever enabling permissive `trust proxy: true`.
 *
 * Examples:
 * - Unset / empty: defaults to `1` (trusts 1 upstream proxy hop: Vite dev proxy or a single Nginx/PaaS proxy).
 * - "0" / "false": returns `false` (app is directly exposed with no reverse proxy; ignores X-Forwarded-For).
 * - "1", "2", ...: trusts that exact number of upstream proxy hops (e.g. "2" for CDN + load balancer).
 * - "loopback" / "linklocal" / "uniquelocal": trusts Express's built-in CIDR presets.
 */
function parseTrustProxy(rawValue = process.env.TRUST_PROXY) {
    if (rawValue === undefined || rawValue === null || String(rawValue).trim() === "") {
        return 1;
    }

    const normalized = String(rawValue).trim().toLowerCase();

    if (normalized === "true") {
        throw new Error(
            'TRUST_PROXY="true" is not permitted because it allows IP spoofing. Use "0"/"false", a hop count like "1" or "2", or "loopback".'
        );
    }

    if (normalized === "false" || normalized === "0") {
        return false;
    }

    if (/^\d+$/.test(normalized)) {
        const hops = Number.parseInt(normalized, 10);
        if (hops > 0 && hops <= 10) {
            return hops;
        }
        throw new Error("TRUST_PROXY hop count must be between 1 and 10.");
    }

    if (VALID_TRUST_PROXY_PRESETS.has(normalized)) {
        return normalized;
    }

    throw new Error(`Unsupported TRUST_PROXY value: "${rawValue}".`);
}

function getAllowedOrigins() {
    if (!process.env.CORS_ORIGIN) return [];

    return process.env.CORS_ORIGIN.split(",")
        .map((origin) => origin.trim())
        .filter(Boolean);
}

/**
 * Computes environment-aware auth cookie flags.
 *
 * - Single-origin deployments (dev Vite proxy or production `/api` reverse proxy without `CORS_ORIGIN`)
 *   use `SameSite=Lax`, which natively prevents cross-site CSRF on state-changing requests.
 * - Cross-origin production deployments (`CORS_ORIGIN` configured, or `COOKIE_SAME_SITE=none`)
 *   use `SameSite=None; Secure`, paired with `csrfProtection` middleware.
 */
function getCookieOptions(includeMaxAge = true) {
    const isProduction = process.env.NODE_ENV === "production";
    const allowedOrigins = getAllowedOrigins();

    let sameSite = isProduction && allowedOrigins.length > 0 ? "none" : "lax";
    if (
        process.env.COOKIE_SAME_SITE !== undefined &&
        String(process.env.COOKIE_SAME_SITE).trim() !== ""
    ) {
        const requested = String(process.env.COOKIE_SAME_SITE).trim().toLowerCase();
        if (!VALID_SAME_SITE_VALUES.has(requested)) {
            throw new Error(`Invalid COOKIE_SAME_SITE value: "${process.env.COOKIE_SAME_SITE}".`);
        }
        sameSite = requested;
    }

    let secure = isProduction || sameSite === "none";
    if (
        process.env.COOKIE_SECURE !== undefined &&
        String(process.env.COOKIE_SECURE).trim() !== ""
    ) {
        const normalizedSecure = String(process.env.COOKIE_SECURE).trim().toLowerCase();
        if (normalizedSecure !== "true" && normalizedSecure !== "false") {
            throw new Error(
                `Invalid COOKIE_SECURE value: "${process.env.COOKIE_SECURE}". Expected "true" or "false".`
            );
        }
        secure = normalizedSecure === "true";
    }

    if (sameSite === "none" && !secure) {
        throw new Error(
            'Invalid cookie configuration: COOKIE_SECURE="false" cannot be used when SameSite=None is configured.'
        );
    }

    const options = {
        httpOnly: true,
        secure,
        sameSite,
        path: "/"
    };

    if (includeMaxAge) {
        options.maxAge = SEVEN_DAYS_MS;
    }

    return options;
}

function getOwnOrigin(req) {
    const trustProxyEnabled = Boolean(req.app?.get("trust proxy"));
    const forwardedHost = trustProxyEnabled ? req.get("x-forwarded-host") : "";
    const rawHost = forwardedHost ? forwardedHost.split(",")[0].trim() : req.get("host");
    return rawHost ? `${req.protocol}://${rawHost}` : "";
}

function parseOriginFromReferer(refererHeader) {
    try {
        return new URL(refererHeader).origin;
    } catch {
        return null;
    }
}

/**
 * CSRF protection for all state-changing routes (login, logout, signup, blog, comment, like).
 *
 * Combines Fetch Metadata (`Sec-Fetch-Site`), strict `Origin`/`Referer` verification,
 * and a custom `X-Requested-With` header requirement whenever cross-site cookies
 * (`SameSite=None`) are enabled so cross-site HTML forms or `no-cors` fetches cannot succeed.
 */
function csrfProtection(req, res, next) {
    if (SAFE_HTTP_METHODS.has(req.method)) {
        return next();
    }

    const allowedOrigins = new Set(getAllowedOrigins());
    const ownOrigin = getOwnOrigin(req);
    if (ownOrigin) {
        allowedOrigins.add(ownOrigin);
    }

    const secFetchSite = typeof req.headers["sec-fetch-site"] === "string"
        ? req.headers["sec-fetch-site"].trim().toLowerCase()
        : "";
    const originHeader = typeof req.headers.origin === "string"
        ? req.headers.origin.trim()
        : "";
    const refererHeader = typeof req.headers.referer === "string"
        ? req.headers.referer.trim()
        : "";

    const isSameOriginFetch = secFetchSite === "same-origin";

    // When `Origin` is present (including "null" from sandboxed frames), it must match
    // an allowed origin unless the browser explicitly certifies `Sec-Fetch-Site: same-origin`
    // (such as through Vite's dev proxy where `Host` is rewritten).
    if (originHeader) {
        if (!isSameOriginFetch && !allowedOrigins.has(originHeader)) {
            return res.status(403).json({
                success: false,
                message: "Cross-site request blocked by CSRF protection"
            });
        }
    } else if (secFetchSite && !isSameOriginFetch) {
        // Cross-site or same-site browser request without an allowed Origin header.
        return res.status(403).json({
            success: false,
            message: "Cross-site request blocked by CSRF protection"
        });
    } else if (refererHeader) {
        const refererOrigin = parseOriginFromReferer(refererHeader);
        if (!refererOrigin || !allowedOrigins.has(refererOrigin)) {
            return res.status(403).json({
                success: false,
                message: "Untrusted referer blocked by CSRF protection"
            });
        }
    }

    // In cross-site cookie mode (`SameSite=None`), HTML <form> submissions and `no-cors`
    // fetches cannot attach custom request headers. Requiring `X-Requested-With` forces
    // CORS preflight enforcement even if an older browser omits Origin/Fetch Metadata.
    const { sameSite } = getCookieOptions(false);
    if (sameSite === "none") {
        const requestedWith = typeof req.headers["x-requested-with"] === "string"
            ? req.headers["x-requested-with"].trim()
            : "";

        if (!requestedWith) {
            return res.status(403).json({
                success: false,
                message: "Missing required CSRF protection header"
            });
        }
    }

    return next();
}

module.exports = {
    parseTrustProxy,
    getAllowedOrigins,
    getCookieOptions,
    csrfProtection
};
