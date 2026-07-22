import React from "react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import remarkGfm from "remark-gfm";
import remarkDirective from "remark-directive";
import rehypeKatex from "rehype-katex";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vs } from "react-syntax-highlighter/dist/esm/styles/prism";
import { visit, SKIP } from "unist-util-visit";
import { toString } from "mdast-util-to-string";
import type { Node, Parent } from "unist";
import type { Root as MdastRoot, RootContent } from "mdast";
import type { Root as HastRoot, Element } from "hast";

import "katex/dist/katex.min.css";
import "@/styles/markdown.css";

// ---------------------------------------------------------------------------
// Type Definitions
// ---------------------------------------------------------------------------

interface DirectiveData {
    hName?: string;
    hProperties?: Record<string, unknown>;
}

type DirectiveNode = Node & {
    type: "textDirective" | "leafDirective" | "containerDirective";
    name: string;
    attributes?: Record<string, unknown>;
    label?: string;
    children?: RootContent[];
    data?: DirectiveData;
};

interface BaseRendererProps extends React.HTMLAttributes<HTMLElement> {
    node?: Node;
    children?: React.ReactNode;
}

interface DirectiveRenderProps {
    node?: Node;
    children?: React.ReactNode;
}

interface CalloutProps {
    type?: string;
    title?: string;
    open?: boolean;
    children?: React.ReactNode;
}

interface AlignProps {
    align?: string;
    children?: React.ReactNode;
}

interface EpigraphProps {
    source?: string;
    children?: React.ReactNode;
}

interface CodeBlockProps {
    language?: string;
    value: string;
}

interface MarkdownRendererProps {
    children: string;
    className?: string;
}

interface CalloutRendererProps extends DirectiveRenderProps {
    type?: string;
    title?: string;
    open?: boolean;
}

interface AlignRendererProps extends DirectiveRenderProps {
    align?: string;
}

interface EpigraphRendererProps extends DirectiveRenderProps {
    source?: string;
}

// ---------------------------------------------------------------------------
// Remark plugin – directives (callouts, align, epigraph)
// ---------------------------------------------------------------------------

const CALLOUT_TYPES = ["warning", "error", "success", "info"];

// Directives this renderer knows how to render. Any other directive is
// disabled: inline/leaf forms are removed entirely, containers are unwrapped
// (content kept, but the shell, its label line and attributes are dropped).
// Unregistered names must NOT be passed through as hName: invalid tag names
// (e.g. ":1") crash React during SSR/prerender ("Invalid tag: 1") and on the
// client ("did not match the Name production"), and valid-but-unknown names
// would let user input inject arbitrary elements (iframe, form, style, ...)
// past skipHtml.
const REGISTERED_DIRECTIVES = new Set<string>([
    ...CALLOUT_TYPES,
    "align",
    "epigraph",
]);

const remarkDirectives = () => {
    return (tree: MdastRoot) => {
        visit(
            tree,
            ["textDirective", "leafDirective", "containerDirective"],
            (node: Node, index: number | undefined, parent: Parent | undefined) => {
                const dn = node as DirectiveNode;
                const name = dn.name;

                // Whitelist: unregistered directives are disabled. For inline
                // and leaf forms the whole construct (incl. label) is removed;
                // containers keep their content but lose the shell, the label
                // line and attributes (the label is stored as the first child
                // starting on the directive's own line — same convention the
                // callout title extraction uses). This also covers invalid
                // names like "1" that would crash React if passed through.
                // [SKIP, index] stops visit from descending into the removed
                // shell and makes traversal continue at the spliced-in
                // content, so nested unregistered containers unwrap as well.
                if (!REGISTERED_DIRECTIVES.has(name)) {
                    if (parent && typeof index === "number") {
                        if (dn.type === "containerDirective") {
                            let content = dn.children || [];
                            if (content.length > 0) {
                                const firstChild = content[0];

                                const directiveLine = dn.position?.start.line;
                                const childLine = firstChild.position?.start.line;

                                if (directiveLine && directiveLine === childLine) {
                                    content = content.slice(1);
                                }
                            }
                            parent.children.splice(index, 1, ...content);
                        } else {
                            // text/leaf: children are just the label — drop it all
                            parent.children.splice(index, 1);
                        }
                        return [SKIP, index];
                    }
                    return SKIP;
                }

                if (CALLOUT_TYPES.includes(name)) {
                    let title = "";
                    if (dn.children && dn.children.length > 0) {
                        const firstChild = dn.children[0];

                        const directiveLine = dn.position?.start.line;
                        const childLine = firstChild.position?.start.line;

                        if (directiveLine && directiveLine === childLine) {
                            title = toString(firstChild);
                            dn.children.shift();
                        }
                    }

                    dn.data = dn.data || {};
                    dn.data.hName = "callout";
                    const hProperties: Record<string, unknown> = {
                        type: name,
                        title: title,
                    };
                    if (dn.attributes && "open" in dn.attributes) {
                        hProperties.open = true;
                    }
                    dn.data.hProperties = hProperties;
                    return;
                }

                if (name === "align") {
                    const attrs = dn.attributes || {};
                    let align = (attrs.align as string) || "";
                    if (!align) {
                        if ("left" in attrs) align = "left";
                        else if ("center" in attrs) align = "center";
                        else if ("right" in attrs) align = "right";
                    }
                    dn.data = dn.data || {};
                    dn.data.hName = "align";
                    dn.data.hProperties = { align };
                    return;
                }


                if (name === "epigraph") {
                    let source = "";

                    if (dn.children && dn.children.length > 0) {
                        const firstChild = dn.children[0];

                        const directiveLine = dn.position?.start.line;
                        const childLine = firstChild.position?.start.line;

                        if (directiveLine && directiveLine === childLine) {
                            source = toString(firstChild);
                            dn.children.shift();
                        }
                    }

                    dn.data = dn.data || {};
                    dn.data.hName = "epigraph";
                    dn.data.hProperties = {
                        source: source,
                    };
                    return;
                }

            }
        );
    };
};

// ---------------------------------------------------------------------------
// Rehype plugin – Table merge
// ---------------------------------------------------------------------------

const rehypeTableMerge = () => {
    return (tree: HastRoot) => {
        visit(tree, { tagName: "table" }, (tableNode: Element) => {
            const rows: Element[] = [];
            // Flatten rows from thead/tbody if present
            for (const child of tableNode.children) {
                if (child.type === "element") {
                    if (child.tagName === "tr") {
                        rows.push(child);
                    } else if (child.tagName === "thead" || child.tagName === "tbody") {
                        for (const row of child.children) {
                            if (row.type === "element" && row.tagName === "tr") {
                                rows.push(row);
                            }
                        }
                    }
                }
            }

            const matrix: (Element | null)[][] = [];

            for (let r = 0; r < rows.length; r++) {
                if (!matrix[r]) matrix[r] = [];
                const cells = rows[r].children.filter(
                    (c): c is Element => c.type === "element" && (c.tagName === "td" || c.tagName === "th")
                );

                let colIdx = 0;
                const removals = new Set<Element>();

                for (const cell of cells) {
                    // Find next available slot in matrix
                    while (matrix[r][colIdx]) colIdx++;

                    // Check for merge marker
                    const marker = getMarker(cell);

                    if (marker === "<" && colIdx > 0) {
                        // Merge Left
                        let target: Element | null = null;
                        // Scan backwards to find the master cell for this position
                        for (let k = colIdx - 1; k >= 0; k--) {
                            if (matrix[r][k]) {
                                target = matrix[r][k];
                                break;
                            }
                        }

                        if (target) {
                            target.properties = target.properties || {};
                            const currentSpan = (target.properties.colSpan as number) || 1;
                            target.properties.colSpan = currentSpan + 1;

                            matrix[r][colIdx] = target;
                            removals.add(cell);
                        } else {
                            matrix[r][colIdx] = cell;
                        }
                    } else if (marker === "^" && r > 0) {
                        // Merge Up
                        const target = matrix[r - 1] ? matrix[r - 1][colIdx] : null;

                        if (target) {
                            target.properties = target.properties || {};
                            const currentSpan = (target.properties.rowSpan as number) || 1;
                            target.properties.rowSpan = currentSpan + 1;

                            matrix[r][colIdx] = target;
                            const colSpan = (target.properties.colSpan as number) || 1;
                            for (let k = 1; k < colSpan; k++) {
                                matrix[r][colIdx + k] = target;
                            }

                            removals.add(cell);
                        } else {
                            matrix[r][colIdx] = cell;
                        }
                    } else {
                        // Normal cell
                        matrix[r][colIdx] = cell;

                        const cSpan = (cell.properties?.colSpan as number) || 1;
                        for (let k = 1; k < cSpan; k++) {
                            matrix[r][colIdx + k] = cell;
                        }
                    }
                    colIdx++;
                }

                if (removals.size > 0) {
                    rows[r].children = rows[r].children.filter(c => !removals.has(c as Element));
                }
            }
        });
    };
};

function getMarker(cell: Element): string | null {
    // Check if the cell content is strictly a merge marker or an escaped marker
    if (cell.children.length === 1) {
        const child = cell.children[0];
        if (child.type === "text") {
            const text = child.value.trim();

            // Handle standard merge markers
            if (text === "<" || text === "^") {
                return text;
            }

            // Handle escaped markers: `\<` or `\^`
            // Markdown source `\<` usually parses to `<` (unescaped), but `\\<` parses to `\<`.
            // We assume the requirement implies handling the escaped string case.
            if (text === "\\<" || text === "\\^") {
                // Fix the text content to display the symbol correctly
                child.value = text.substring(1);
                return null; // Do not merge
            }
        }
    }
    return null;
}

// ---------------------------------------------------------------------------
// React components
// ---------------------------------------------------------------------------

const Callout: React.FC<CalloutProps> = ({ type = "warning", title, open, children }) => {
    // Requirement: `{open}` controls default state. Removed `|| type === "success"` logic.
    const [isOpen, setIsOpen] = React.useState(!!open);

    // Requirement: Root <details> should contain className `callout` and `callout-${type}`.
    return (
        <details className={`callout callout-${type}`} open={isOpen}>
            {title && (
                <summary
                    onClick={(e) => {
                        e.preventDefault();
                        setIsOpen((v) => !v);
                    }}
                >
                    {title}
                </summary>
            )}
            <div>{children}</div>
        </details>
    );
};

const Align: React.FC<AlignProps> = ({ align, children }) => (
    <div
        style={{
            textAlign: (align as React.CSSProperties["textAlign"]) || "left",
        }}
    >
        {children}
    </div>
);

const Epigraph: React.FC<EpigraphProps> = ({ source, children }) => (
    // Requirement: <div class="epigraph has-source">... 
    // Added conditional has-source class.
    <div className={`epigraph ${source ? "has-source" : ""}`}>
        <div>{children}</div>
        {source && <p>{source}</p>}
    </div>
);

const CodeBlock: React.FC<CodeBlockProps> = ({ language, value }) => (
    <SyntaxHighlighter
        language={language}
        style={vs}
        showLineNumbers
        customStyle={{
            margin: 0,
            borderRadius: "4px",
            padding: "12px",
            fontSize: "14px",
        }}
    >
        {value}
    </SyntaxHighlighter>
);

// ---------------------------------------------------------------------------
// MarkdownRenderer
// ---------------------------------------------------------------------------

export default function MarkdownRenderer({
    children,
    className = ""
}: MarkdownRendererProps) {
    const components = {
        callout: ({ node: _, ...props }: CalloutRendererProps) => (
            <Callout {...props} />
        ),

        align: ({ node: _, ...props }: AlignRendererProps) => (
            <Align {...props} />
        ),

        epigraph: ({ node: _, ...props }: EpigraphRendererProps) => (
            <Epigraph {...props} />
        ),

        code: ({
            node: _,
            className,
            children,
            ...props
        }: BaseRendererProps) => {
            const match = /language-(\w+)/.exec(className || "");
            const language = match ? match[1] : undefined;

            if (language) {
                return (
                    <CodeBlock
                        language={language}
                        value={children !== undefined ? String(children).replace(/\n$/, "") : ""}
                    />
                );
            }
            return (
                <code className={className} {...props}>
                    {children}
                </code>
            );
        },

        a: ({ node: _, ...props }: BaseRendererProps) => (
            <a target="_blank" rel="noopener noreferrer" {...props} />
        ),

        table: ({ node: _, ...props }: BaseRendererProps) => (
            <div className="table-container">
                <table {...props} />
            </div>
        ),
    } as unknown as React.ComponentProps<typeof ReactMarkdown>["components"];

    return (
        <div className={`markdown-body ${className}`}>
            <ReactMarkdown
                remarkPlugins={[
                    remarkMath,
                    remarkGfm,
                    remarkDirective,
                    remarkDirectives,
                ]}
                rehypePlugins={[
                    [rehypeKatex, { throwOnError: false }],
                    rehypeTableMerge,
                ]}
                components={components}
                skipHtml={true}
            >
                {children}
            </ReactMarkdown>
        </div>
    );
}
