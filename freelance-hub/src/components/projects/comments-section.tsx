"use client";

import { useEffect, useState, useCallback, FormEvent } from "react";
import { format } from "date-fns";
import { MessageSquare, Send, User, RotateCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

interface CommentItem {
  _id: string;
  project: string;
  content: string;
  author: string;
  createdAt: string;
}

interface CommentsSectionProps {
  projectId: string;
  onCommentAdded?: () => void;
}

export function CommentsSection({ projectId, onCommentAdded }: CommentsSectionProps) {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [content, setContent] = useState("");
  const [author, setAuthor] = useState("Freelancer");

  const fetchComments = useCallback(async (isSilent = false) => {
    try {
      if (!isSilent) setLoading(true);

      const res = await fetch(`/api/projects/${projectId}/comments`);
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Failed to load project comments");
      }

      setComments(json.data.comments || []);
    } catch (err: any) {
      toast.error(err.message || "Failed to load comments");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      toast.error("Please enter a comment or note");
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch(`/api/projects/${projectId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: content.trim(),
          author: author.trim() || "Freelancer",
        }),
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Failed to post comment");
      }

      toast.success("Comment added successfully");
      setContent("");
      // Add the new comment to the list
      setComments((prev) => [json.data, ...prev]);
      if (onCommentAdded) {
        onCommentAdded();
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to add comment");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="shadow-xs">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div>
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-primary" />
            Project Notes & Discussion
          </CardTitle>
          <CardDescription className="text-xs">
            Internal comments, client conversation logs, and quick reminders
          </CardDescription>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
          onClick={() => fetchComments(true)}
          disabled={loading || submitting}
        >
          <RotateCw className="h-3.5 w-3.5 mr-1.5" />
          Refresh
        </Button>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* New Comment Form */}
        <form onSubmit={handleSubmit} className="space-y-3 bg-muted/30 p-3.5 rounded-lg border border-border">
          <div className="flex gap-2">
            <div className="w-1/3">
              <Input
                placeholder="Author (e.g. Lead Dev)"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="h-8 text-xs bg-background"
                maxLength={50}
              />
            </div>
            <div className="flex-1 flex justify-end">
              <Button
                type="submit"
                size="sm"
                className="h-8 px-3 text-xs gap-1.5"
                disabled={submitting || !content.trim()}
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? "Posting..." : "Post Comment"}
              </Button>
            </div>
          </div>

          <Textarea
            placeholder="Write a project note or comment here..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="min-h-[70px] text-xs resize-none bg-background"
            rows={3}
          />
        </form>

        {/* Comments Feed */}
        {loading ? (
          <div className="space-y-3 py-2">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="space-y-1.5 p-3 rounded-md bg-muted/20">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-3 w-28" />
                </div>
                <Skeleton className="h-4 w-full" />
              </div>
            ))}
          </div>
        ) : comments.length === 0 ? (
          <div className="py-6 text-center text-xs text-muted-foreground">
            No notes or comments yet. Use the box above to add your first project note.
          </div>
        ) : (
          <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
            {comments.map((comment) => (
              <div
                key={comment._id}
                className="p-3.5 rounded-lg border border-border bg-card/60 space-y-1.5 hover:bg-muted/10 transition-colors"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-foreground flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-muted-foreground" />
                    {comment.author || "Freelancer"}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {format(new Date(comment.createdAt), "MMM d, yyyy • h:mm a")}
                  </span>
                </div>
                <p className="text-xs text-foreground/90 whitespace-pre-wrap leading-relaxed">
                  {comment.content}
                </p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
