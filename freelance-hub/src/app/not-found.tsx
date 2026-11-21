import Link from "next/link";
import { ArrowLeft, Home, FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "404 - Page Not Found",
  description: "The page you are looking for could not be found.",
};

export default function NotFound() {
  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 text-center">
      <div className="h-20 w-20 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-6">
        <FileQuestion className="h-10 w-10" />
      </div>

      <span className="text-sm font-semibold uppercase tracking-wider text-primary">
        404 Error
      </span>
      <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mt-2 mb-3">
        Page Not Found
      </h1>
      <p className="text-muted-foreground text-sm max-w-md mx-auto mb-8">
        The page you are looking for does not exist, has been removed, or is temporarily unavailable.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link href="/">
          <Button className="gap-2">
            <Home className="h-4 w-4" />
            Executive Dashboard
          </Button>
        </Link>
        <Link href="/projects">
          <Button variant="outline" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Projects Workspace
          </Button>
        </Link>
      </div>
    </div>
  );
}
