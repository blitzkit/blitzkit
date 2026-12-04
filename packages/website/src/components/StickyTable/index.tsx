import { useEffect, useRef, type ReactNode } from "react";
import { ScrollerCurtains } from "../ScrollerCurtains";
import { Table } from "../Table";
import styles from "./index.module.css";

interface StickyTableProps {
  // A key per column, the row headers' first
  columns: string[];
  // The head's rows
  head: ReactNode;
  // The body's tbodies
  children: ReactNode;
}

// A table whose head sticks to the page while it scrolls sideways. Sticky
// content can't stick past a scroller, so the head is a table of its own,
// sharing the body's column widths and horizontal scroll
export function StickyTable({ columns, head, children }: StickyTableProps) {
  const headScroller = useRef<HTMLDivElement>(null);
  const bodyScroller = useRef<HTMLDivElement>(null);
  const headTable = useRef<HTMLTableElement>(null);
  const bodyTable = useRef<HTMLTableElement>(null);

  useEffect(() => {
    const headElement = headScroller.current!;
    const bodyElement = bodyScroller.current!;
    const headCells = headTable.current!.rows[0].cells;
    const bodyCells = bodyTable.current!.rows[0].cells;
    const headColumns = headTable.current!.getElementsByTagName("col");
    const bodyColumns = bodyTable.current!.getElementsByTagName("col");

    // Each column takes the wider of its head and body, measured with the
    // widths from last time cleared
    const observer = new ResizeObserver(() => {
      for (let index = 0; index < headColumns.length; index++) {
        headColumns[index].style.width = "";
        bodyColumns[index].style.width = "";
      }

      const widths = Array.from(
        headCells,
        (cell, index) =>
          `${Math.max(
            cell.getBoundingClientRect().width,
            bodyCells[index].getBoundingClientRect().width,
          )}px`,
      );

      for (let index = 0; index < widths.length; index++) {
        headColumns[index].style.width = widths[index];
        bodyColumns[index].style.width = widths[index];
      }
    });

    // Following fires a scroll on the follower; echoing it back would drag the
    // scroller in use to a stale position
    let echo: HTMLElement | null = null;

    function follow(source: HTMLElement, target: HTMLElement) {
      return () => {
        if (echo === source) {
          echo = null;
          return;
        }

        if (target.scrollLeft === source.scrollLeft) return;

        echo = target;
        target.scrollLeft = source.scrollLeft;
      };
    }

    const followHead = follow(headElement, bodyElement);
    const followBody = follow(bodyElement, headElement);

    for (const cell of headCells) observer.observe(cell);
    for (const cell of bodyCells) observer.observe(cell);
    headElement.addEventListener("scroll", followHead, { passive: true });
    bodyElement.addEventListener("scroll", followBody, { passive: true });

    return () => {
      observer.disconnect();
      headElement.removeEventListener("scroll", followHead);
      bodyElement.removeEventListener("scroll", followBody);
    };
  }, [columns]);

  const colgroup = (
    <colgroup>
      {columns.map((key) => (
        <col key={key} />
      ))}
    </colgroup>
  );

  return (
    <>
      <div className={styles.head}>
        <div ref={headScroller} className={styles.scroller}>
          <ScrollerCurtains translateWheel={false} />

          <Table.Root ref={headTable} className={styles["head-table"]}>
            {colgroup}
            <Table.Head>{head}</Table.Head>
          </Table.Root>
        </div>
      </div>

      <div ref={bodyScroller} className={styles.scroller}>
        <ScrollerCurtains translateWheel={false} />

        <Table.Root ref={bodyTable} className={styles["body-table"]}>
          {colgroup}
          {children}
        </Table.Root>
      </div>
    </>
  );
}
