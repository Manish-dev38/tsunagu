import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

// Assistant replies can quote mail content, so this renderer is the one place
// untrusted text becomes markup: raw HTML is never rendered, and images become
// their alt text so a crafted mail cannot load a remote pixel.
const components: Components = {
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noreferrer noopener">
      {children}
    </a>
  ),
  img: ({ alt }) => (alt ? <span>{alt}</span> : null),
};

export function MessageText({ content }: { content: string }) {
  return (
    <div className="msg-md">
      <Markdown remarkPlugins={[remarkGfm]} skipHtml components={components}>
        {content}
      </Markdown>
    </div>
  );
}
