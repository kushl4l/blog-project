/**
 * Utilities for converting the flat `GET /comment/:blogId` list into a nested
 * threaded discussion tree using `parentComment`.
 */

/**
 * Builds a nested comment tree from a flat array of comments.
 *
 * - Root comments (`parentComment == null`) are ordered newest-first.
 * - Nested replies are ordered oldest-first so conversations read naturally top-to-bottom.
 * - If a reply's `parentComment` is missing from the list (orphaned parent), it is
 *   promoted safely to the root list with `missingParent: true` instead of being lost.
 */
export function buildCommentTree(flatComments = []) {
  const nodesById = new Map();

  for (const comment of flatComments) {
    if (!comment?._id) continue;
    nodesById.set(String(comment._id), {
      ...comment,
      replies: [],
      parentAuthorName: null,
      missingParent: false,
    });
  }

  const roots = [];

  for (const node of nodesById.values()) {
    const parentId = node.parentComment ? String(node.parentComment) : null;

    if (!parentId) {
      roots.push(node);
      continue;
    }

    const parentNode = nodesById.get(parentId);
    if (parentNode && parentId !== String(node._id)) {
      node.parentAuthorName = parentNode.createdBy?.fullName || "Reader";
      parentNode.replies.push(node);
    } else {
      // Parent comment was deleted or unavailable in the flat payload
      node.missingParent = true;
      roots.push(node);
    }
  }

  // Sort root comments newest-first
  roots.sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );

  // Sort nested replies chronologically (oldest-first) recursively
  function sortRepliesChronologically(list) {
    list.sort(
      (a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
    );
    for (const item of list) {
      if (item.replies.length > 0) {
        sortRepliesChronologically(item.replies);
      }
    }
  }

  for (const root of roots) {
    if (root.replies.length > 0) {
      sortRepliesChronologically(root.replies);
    }
  }

  return roots;
}

/**
 * Removes a comment and all of its descendants from a flat comment array,
 * matching the backend's recursive `deleteCommentAndReplies` behavior.
 */
export function removeCommentSubtree(flatComments = [], targetCommentId) {
  const targetId = String(targetCommentId);
  const idsToRemove = new Set([targetId]);

  let added = true;
  while (added) {
    added = false;
    for (const comment of flatComments) {
      const id = String(comment._id);
      const parentId = comment.parentComment ? String(comment.parentComment) : null;

      if (parentId && idsToRemove.has(parentId) && !idsToRemove.has(id)) {
        idsToRemove.add(id);
        added = true;
      }
    }
  }

  return flatComments.filter((comment) => !idsToRemove.has(String(comment._id)));
}

/**
 * Counts how many total nested replies exist beneath a comment node.
 */
export function countDescendantReplies(commentNode) {
  if (!commentNode?.replies?.length) return 0;

  return commentNode.replies.reduce(
    (total, reply) => total + 1 + countDescendantReplies(reply),
    0
  );
}
