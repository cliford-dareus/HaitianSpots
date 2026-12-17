import React from "react";
import { useGetCommentsQuery } from "../../features/api/commentApi";

const formatDate = (iso) => {
  if (!iso) return "Recently";
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "Recently";
  }
};

const CommentList = ({ locationId }) => {
  const { data, isLoading } = useGetCommentsQuery(locationId, {
    skip: !locationId,
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2].map((n) => (
          <div
            key={n}
            className="h-20 rounded-lg bg-neutral-100 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <p className="text-sm text-neutral-500 py-6 border-t border-neutral-200">
        No community notes yet. Share your experience with this spot above.
      </p>
    );
  }

  return (
    <div className="divide-y divide-neutral-200 border-t border-neutral-200">
      {data.map((comment) => {
        const author = comment?.user?.userName || "Community Member";
        const initials = author.slice(0, 2).toUpperCase();
        return (
          <article key={comment._id} className="py-5 flex items-start gap-4">
            <div
              className="w-9 h-9 rounded-full bg-neutral-950 text-white text-xs font-medium flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              {initials}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2 text-xs text-neutral-500">
                <span className="font-semibold text-neutral-950">{author}</span>
                <span aria-hidden="true">·</span>
                <span>{formatDate(comment.createdAt)}</span>
              </div>
              <p className="text-sm text-neutral-700 leading-relaxed">
                {comment.content}
              </p>
            </div>
          </article>
        );
      })}
    </div>
  );
};

export default CommentList;
