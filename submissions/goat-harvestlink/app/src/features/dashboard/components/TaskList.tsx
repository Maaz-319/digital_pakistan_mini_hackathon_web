import { ChevronRight, CircleAlert, CircleDot } from "lucide-react";
import { useTranslations } from "next-intl";
import { figure } from "@/components/shared/figure";
import { hasPage } from "@/components/shell/navigation";
import { Link } from "@/i18n/navigation";
import type { Task } from "../queries";

type TaskListProps = {
  tasks: Task[];
  /** Needs an answer, instead of only being under way. */
  isUrgent?: boolean;
};

/** One line per kind of work. A line links to its page as soon as that page exists. */
export function TaskList({ tasks, isUrgent = false }: TaskListProps) {
  const t = useTranslations("dashboard.tasks");
  const Icon = isUrgent ? CircleAlert : CircleDot;
  const row = "flex min-h-14 items-center gap-3 px-4 py-2";

  return (
    <ul className="divide-y panel">
      {tasks.map(({ key, count, href }) => {
        const text = (
          <>
            <Icon
              aria-hidden
              className={`size-5 shrink-0 ${isUrgent ? "text-waiting" : "text-active"}`}
              strokeWidth={1.75}
            />
            <span className="min-w-0 flex-1 font-medium">
              {t.rich(key, { count, n: figure })}
            </span>
          </>
        );
        return (
          <li key={key}>
            {hasPage(href) ? (
              <Link href={href} className={`${row} hover:bg-muted`}>
                {text}
                <ChevronRight
                  aria-hidden
                  className="size-5 shrink-0 rtl:rotate-180"
                  strokeWidth={1.75}
                />
              </Link>
            ) : (
              <div className={row}>{text}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
