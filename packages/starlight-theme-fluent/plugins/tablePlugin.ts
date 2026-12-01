import { dialogTriggerAttributes } from "../components/dialog/triggerAttributes.ts";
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

const element = (
  tagName: string,
  className: string[] = [],
  children: HastNode[] = [],
  properties = {}
): HastElement => ({
  type: "element",
  tagName,
  properties: { className, ...properties },
  children
});

const text = (value: string): HastNode => ({ type: "text", value });

export const createFluentTablePlugin = (t: Translate = defaultTranslate) => ({
  name: "starlight-fluent-tables",
  element: {
    filter: ["table"],
    visit(table: Readonly<HastElement>) {
      const tableCopy = structuredClone(table) as HastNode;
      const expandButton = element(
        "button",
        ["fluent-table__expand", "sl-link-button", "secondary"],
        [text(t("starlightFluent.table.expand"))],
        {
          ...dialogTriggerAttributes,
          dataDialogLabel: t("starlightFluent.table.dialogLabel"),
          type: "button"
        }
      );

      const tableViewport = element("div", ["fluent-table__viewport"], [tableCopy]);

      return element("div", ["fluent-table"], [expandButton, tableViewport], {
        dataDialogSource: "",
        dataDialogContent: "fluent-table--dialog"
      });
    }
  }
});