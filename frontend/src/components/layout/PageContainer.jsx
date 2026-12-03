/**
 * Consistent editorial container keeping horizontal rhythm across all pages.
 */
export default function PageContainer({ children, className = "", narrow = false }) {
  return (
    <div
      className={`mx-auto w-full px-4 sm:px-6 lg:px-8 ${
        narrow ? "max-w-3xl" : "max-w-6xl"
      } ${className}`}
    >
      {children}
    </div>
  );
}
