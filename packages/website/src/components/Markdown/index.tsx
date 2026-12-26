import MarkdownToJSX from "markdown-to-jsx";
import { Fragment, type ComponentProps } from "react";
import { docImageUrl, isExternalImage } from "../../core/blitzkit/docImages";
import { Code } from "../Code";
import { Heading } from "../Heading";
import { Link } from "../Link";
import { Table } from "../Table";
import { Text } from "../Text";
import styles from "./index.module.css";

interface MarkdownProps {
  content: string;
}

// Loads right away rather than lazily, so images don't grow the page while it
// scrolls to a version and push the target away
function Image({ src, ...props }: ComponentProps<"img">) {
  const resolved = src && isExternalImage(src) ? docImageUrl(src) : src;

  return <img {...props} className={styles.image} src={resolved} />;
}

export function Markdown({ content }: MarkdownProps) {
  return (
    <div className={styles.markdown}>
      <MarkdownToJSX
        options={{
          wrapper: Fragment,
          overrides: {
            h1: {
              component: Heading,
              props: { size: "2", className: styles["heading-1"] },
            },
            h2: {
              component: Heading,
              props: { size: "4", className: styles["heading-2"] },
            },
            h3: {
              component: Heading,
              props: { size: "5", className: styles["heading-3"] },
            },
            p: { component: Text },
            ul: { props: { className: styles.list } },
            ol: { props: { className: styles.list } },
            code: { component: Code },
            a: { component: Link },
            table: { component: Table.Root },
            thead: { component: Table.Head },
            tbody: { component: Table.Body },
            tr: { component: Table.Row },
            th: { component: Table.ColumnHeader },
            td: { component: Table.Cell },
            img: { component: Image },
          },
        }}
      >
        {content}
      </MarkdownToJSX>
    </div>
  );
}
