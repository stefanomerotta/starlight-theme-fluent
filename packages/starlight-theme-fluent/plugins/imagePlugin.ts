import { defaultTranslate, type Translate } from "../translations.ts";

type HastNode = {
  type: string;
  [key: string]: unknown;
};

type HastElement = HastNode & {
  type: "element";
  tagName: string;
  properties: Record<string, unknown>;
  children: HastNode[];
};

type HastContext = {
  parent(node: Readonly<HastNode>): Readonly<HastNode> | undefined;
};

function isInsideDialog(node: Readonly<HastNode>, context?: HastContext): boolean {
  if (!context) return false;
  let parent = context.parent(node);
  while (parent) {
    const element = parent as HastElement;
    const name = typeof parent.name === "string" ? parent.name.toLowerCase() : "";
    if (
      element.tagName === "dialog" || name === "dialog" ||
      element.properties?.dataFluentDialog !== undefined ||
      element.properties?.dataDialogContent !== undefined
    ) return true;
    parent = context.parent(parent);
  }
  return false;
}

function findImages(node: HastNode): HastElement[] {
  if (node.type !== "element") return [];
  const element = node as HastElement;
  if (element.tagName === "img") return [element];
  return element.children.flatMap(findImages);
}

export const createFluentImagePlugin = (t: Translate = defaultTranslate) => ({
  name: "starlight-fluent-images",
  element: {
    filter: ["a"],
    visit(link: Readonly<HastElement>, context?: HastContext) {
      if (isInsideDialog(link, context)) return;
      const href = link.properties.href;
      if (typeof href !== "string" || !href.endsWith("#lightbox")) {
        return;
      }

      const images = link.children.flatMap(findImages);
      const image = images[0];
      if (images.length !== 1 || !image) {
        return;
      }

      const source = href === "#lightbox" ? image.properties.src : href.slice(0, -"#lightbox".length);
      if (typeof source !== "string" || !source) {
        return;
      }

      const alt = typeof image.properties.alt === "string" ? image.properties.alt : "";
      const label = alt.trim() || t("starlightFluent.imageDialog.label");
      const className = Array.isArray(link.properties.className) ? link.properties.className : [];
      const copy = structuredClone(link) as HastElement;

      copy.properties = {
        ...copy.properties,
        className: [...className, "fluent-image"],
        dataImageDialogTrigger: "",
        dataImageDialogSource: "",
        dataImageDialogLabel: label,
        "aria-haspopup": "dialog",
        "aria-expanded": "false",
        "aria-label": t("starlightFluent.image.expand", { label })
      };

      copy.children.push({
        type: "element",
        tagName: "span",
        properties: { hidden: true },
        children: [
          {
            type: "element",
            tagName: "span",
            properties: { className: ["fluent-image-dialog__image-source"], dataImageDialogContent: "" },
            children: [
              {
                type: "element",
                tagName: "img",
                properties: { src: source, alt, loading: "lazy" },
                children: []
              }
            ]
          }
        ]
      });
      
      return copy;
    }
  }
});