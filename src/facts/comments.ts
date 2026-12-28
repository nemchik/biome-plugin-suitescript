// The comments of a file, which hold its tags.
import type {
  AnyJsAstNode,
  JsAstElement,
  TriviaPiece,
} from "@biomejs/runtime/plugin";
import { isToken } from "../lib/ast.ts";
import { fact } from "./fact.ts";

/** What starts a comment in JavaScript, also one of the two HTML forms a script may have. */
const COMMENT_STARTS = ["//", "/*", "<!--", "-->"];

/** Whether `text` may have a comment in it. A string can hold what starts one too. */
const mayHoldComment = (text: string): boolean =>
  COMMENT_STARTS.some((start) => text.includes(start));

/**
 * How many lists inside each other are asked for their text, which holds that of all lists in
 * them: without a limit, reading it would take the depth of the code times its length.
 */
const MOST_LISTS = 16;

/** Every comment below `node`, in source order, those before and after it on its line included. */
export function commentsIn(node: AnyJsAstNode): TriviaPiece[] {
  const comments: TriviaPiece[] = [];
  // Only the text of what stands in a list (statements, arguments) says whether to go into it:
  // each `+` and each call of a long chain has the text of all before it.
  const left: { element: JsAstElement; inList: boolean; lists: number }[] = [
    { element: node, inList: false, lists: 0 },
  ];
  for (let entry = left.pop(); entry; entry = left.pop()) {
    const next = entry.element;
    if (isToken(next)) {
      comments.push(...next.leadingComments(), ...next.trailingComments());
    } else if (
      !entry.inList ||
      entry.lists > MOST_LISTS ||
      mayHoldComment(next.text)
    ) {
      const inList = next.kind.endsWith("_LIST");
      for (const element of next.childrenWithTokens().toReversed())
        left.push({ element, inList, lists: entry.lists + (inList ? 1 : 0) });
    } else {
      // Its text leaves out what stands before its first token and after its last.
      comments.push(
        ...next.leadingTrivia().filter((piece) => piece.isComment()),
        ...next.trailingTrivia().filter((piece) => piece.isComment()),
      );
    }
  }
  return comments;
}

/** Every comment, in source order, end-of-file comments included. */
export const comments = fact((file): readonly TriviaPiece[] =>
  commentsIn(file.root),
);
