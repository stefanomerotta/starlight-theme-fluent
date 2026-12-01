type Widths = Partial<Record<string, number>>;
type PanelSettings = { property: string; min: number; max: number };
type Properties = readonly PanelSettings[];
type Sash = PanelSettings & {
  sash: HTMLDivElement;
  side: "start" | "end";
  anchorName: string;
};
type Panel = PanelSettings & {
  sash: HTMLDivElement;
  element: HTMLElement;
  direction: 1 | -1;
  controller: AbortController;
};
type Drag = {
  panel: Panel;
  pointerId: number;
  startX: number;
  startWidth: number;
  width: number;
  direction: number;
};

const storageKey = "starlight-fluent:panel-widths:v1";
let preferredWidths: Widths | undefined;
let activeController: SashController | undefined;

export function clampWidth(width: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, width));
}

function readWidths(fallback: Widths = {}): Widths {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};

    return Object.fromEntries(
      Object.entries(value).filter(
        ([property, width]) =>
          property.startsWith("--") && typeof width === "number" && Number.isFinite(width) && width > 0
      )
    );
  } catch {
    return fallback;
  }
}

function getSashProperties(scope: ParentNode): Properties {
  const candidates = [...scope.querySelectorAll<HTMLDivElement>(".fluent-sash[data-property]")].flatMap((sash) => {
    const property = sash.dataset.property;
    const minValue = sash.getAttribute("data-min");
    const maxValue = sash.getAttribute("data-max");
    if (!property?.startsWith("--") || !minValue?.trim() || !maxValue?.trim()) return [];

    const min = Number(minValue);
    const max = Number(maxValue);
    if (!Number.isFinite(min) || !Number.isFinite(max) || min <= 0 || max <= min) return [];
    return [{ property, min, max }];
  });
  const counts = new Map<string, number>();
  for (const { property } of candidates) counts.set(property, (counts.get(property) ?? 0) + 1);
  return candidates.filter(({ property }) => counts.get(property) === 1);
}

function applyStoredWidths(root: HTMLElement, properties: Properties, widths: Widths = readWidths()): void {
  const rem = Number.parseFloat(getComputedStyle(root).fontSize) || 16;
  for (const { property, min, max } of properties) {
    const width = widths[property];
    if (width !== undefined) root.style.setProperty(property, `${clampWidth(width, min * rem, max * rem)}px`);
  }
}

export function createPanelWidthsHeadScript(properties: Properties): string {
  return `(() => {
  const storageKey = ${JSON.stringify(storageKey)};
  const properties = ${JSON.stringify(properties)};
  const readWidths = ${readWidths.toString()};
  const clampWidth = ${clampWidth.toString()};
  const applyStoredWidths = ${applyStoredWidths.toString()};
  applyStoredWidths(document.documentElement, properties);
})();`;
}

function anchorTargets(page: HTMLElement, sashes: readonly Sash[]): Map<string, HTMLElement | null> {
  const names = new Set(sashes.map(({ anchorName }) => anchorName).filter((name) => name.startsWith("--")));
  const targets = new Map<string, HTMLElement | null>();

  for (const element of [page, ...page.querySelectorAll<HTMLElement>("*")]) {
    for (const value of getComputedStyle(element).getPropertyValue("anchor-name").split(",")) {
      const name = value.trim();
      if (!names.has(name)) continue;
      if (!targets.has(name)) targets.set(name, element);
      else if (targets.get(name) !== element) targets.set(name, null);
    }
  }
  return targets;
}

function uniqueId(document: Document, property: string): string {
  const base = `fluent-${property.slice(2).replace(/[^a-zA-Z0-9_-]/g, "-")}`;
  let id = base;
  let suffix = 2;
  while (document.getElementById(id)) id = `${base}-${suffix++}`;
  return id;
}

class SashController {
  private readonly page: HTMLElement;
  private readonly root: HTMLElement;
  private readonly controller = new AbortController();
  private readonly resizeObserver: ResizeObserver;
  private readonly panels = new Map<HTMLDivElement, Panel>();
  private readonly baseProperties = new Map<string, string>();
  private readonly renderedWidths = new Map<string, number>();
  private widths: Widths;
  private drag: Drag | undefined;
  private frame: number | undefined;
  private idleTimer: ReturnType<typeof setTimeout> | undefined;
  private rtl = false;
  private rootDirection = "";
  private rootFontSize = "";

  constructor(page: HTMLElement) {
    this.page = page;
    this.root = page.ownerDocument.documentElement;
    this.widths = preferredWidths ?? readWidths();
    preferredWidths ??= this.widths;
    this.resizeObserver = new ResizeObserver(this.scheduleRender);

    const { signal } = this.controller;
    window.addEventListener("pointermove", this.activity, { signal, passive: true });
    window.addEventListener("resize", this.onResize, { signal });
    window.addEventListener("blur", this.onBlur, { signal });
    window.addEventListener("storage", this.onStorage, { signal });

    this.resolvePanels();
    this.activity();
    this.render();
  }

  private readonly activity = (): void => {
    this.page.removeAttribute("data-fluent-sash-idle");
    clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => this.page.setAttribute("data-fluent-sash-idle", ""), 2000);
  };

  private readonly onBlur = (): void => this.finishDrag();

  private readonly onResize = (): void => {
    if (this.updateRootMetrics()) this.scheduleRender();
  };

  private readonly onStorage = (event: StorageEvent): void => {
    if (event.key !== storageKey && event.key !== null) return;
    this.finishDrag(true);
    this.widths = readWidths();
    preferredWidths = { ...this.widths };
    for (const { property } of getSashProperties(this.page)) this.restoreBase(property);
    this.scheduleRender();
  };

  private readonly scheduleRender = (): void => {
    if (this.frame !== undefined) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = undefined;
      this.render();
    });
  };

  private rememberBase(properties: Properties): void {
    for (const { property } of properties) {
      if (!this.baseProperties.has(property)) {
        this.baseProperties.set(property, this.widths[property] === undefined ? this.root.style.getPropertyValue(property) : "");
      }
    }
  }

  private restoreBase(property: string): void {
    const value = this.baseProperties.get(property) ?? "";
    if (value) this.root.style.setProperty(property, value);
    else this.root.style.removeProperty(property);
  }

  private limits(panel: Panel): { min: number; max: number } {
    const rem = Number.parseFloat(this.rootFontSize) || 16;
    return { min: panel.min * rem, max: panel.max * rem };
  }

  private updateRootMetrics(): boolean {
    const style = getComputedStyle(this.root);
    const direction = style.direction;
    const fontSize = style.fontSize;
    const changed = direction !== this.rootDirection || fontSize !== this.rootFontSize;
    this.rootDirection = direction;
    this.rootFontSize = fontSize;
    this.rtl = direction === "rtl";
    return changed;
  }

  private isVisible(element: HTMLElement): boolean {
    const rect = element.getBoundingClientRect();
    const visibility = typeof element.checkVisibility !== "function" ||
      element.checkVisibility({ visibilityProperty: true, opacityProperty: true });
    return rect.width > 0 && rect.height > 0 && visibility;
  }

  private direction(panel: Panel): 1 | -1 {
    return panel.direction * (this.rtl ? -1 : 1) as 1 | -1;
  }

  private render(): void {
    if (this.frame !== undefined) {
      cancelAnimationFrame(this.frame);
      this.frame = undefined;
    }

    if (this.drag && !this.isVisible(this.drag.panel.element)) this.finishDrag();
    this.updateRootMetrics();
    this.renderedWidths.clear();

    for (const panel of this.panels.values()) {
      const visible = this.isVisible(panel.element);
      if (panel.sash.hidden === visible) panel.sash.hidden = !visible;
      if (!visible) continue;

      const { min, max } = this.limits(panel);
      const requested = this.drag?.panel === panel
        ? this.drag.width
        : this.widths[panel.property] ?? (Number.parseFloat(getComputedStyle(panel.element).width) || 0);
      const width = clampWidth(requested, min, max);
      if (this.drag?.panel === panel) this.drag.width = width;
      this.renderedWidths.set(panel.property, width);

      if (this.widths[panel.property] !== undefined || this.drag?.panel === panel) {
        if (this.root.style.getPropertyValue(panel.property) !== `${width}px`) {
          this.root.style.setProperty(panel.property, `${width}px`);
        }
      } else {
        this.restoreBase(panel.property);
      }

      panel.sash.setAttribute("aria-valuemin", String(Math.round(min)));
      panel.sash.setAttribute("aria-valuemax", String(Math.round(max)));
      panel.sash.setAttribute("aria-valuenow", String(Math.round(width)));
      panel.sash.setAttribute("aria-valuetext", `${Math.round(width)} px`);

      const direction = this.direction(panel);
      let cursor = "ew-resize";
      if (width <= min) cursor = direction > 0 ? "e-resize" : "w-resize";
      else if (width >= max) cursor = direction > 0 ? "w-resize" : "e-resize";
      panel.sash.style.cursor = cursor;
      if (panel.sash.classList.contains("active")) {
        this.root.style.setProperty("--fluent-resize-cursor", cursor);
      }
    }
  }

  private resolvePanels(): void {
    let changed = false;
    const settings = getSashProperties(this.page);
    this.rememberBase(settings);
    const byProperty = new Map(settings.map((setting) => [setting.property, setting]));
    const candidates = [...this.page.querySelectorAll<HTMLDivElement>(".fluent-sash[data-property]")].flatMap((sash) => {
      const property = sash.dataset.property;
      const setting = property ? byProperty.get(property) : undefined;
      const side = sash.dataset.side;
      if (!setting || (side !== "start" && side !== "end")) {
        if (!sash.hidden) sash.hidden = true;
        return [];
      }
      return [{ ...setting, sash, side, anchorName: getComputedStyle(sash).getPropertyValue("position-anchor").trim() }];
    });

    const anchors = anchorTargets(this.page, candidates);
    const resolved = new Map<HTMLDivElement, Panel>();
    for (const candidate of candidates) {
      const element = anchors.get(candidate.anchorName);
      if (!element) continue;

      const direction = candidate.side === "end" ? 1 : -1;
      const previous = this.panels.get(candidate.sash);
      if (
        previous && previous.element === element && previous.property === candidate.property &&
        previous.min === candidate.min && previous.max === candidate.max && previous.direction === direction
      ) {
        candidate.sash.setAttribute("aria-controls", element.id);
        resolved.set(candidate.sash, previous);
        continue;
      }

      if (previous) {
        if (this.drag?.panel === previous) this.finishDrag(true);
        previous.controller.abort();
        this.resizeObserver.unobserve(previous.element);
        if (previous.property !== candidate.property) {
          this.restoreBase(previous.property);
        }
      }
      changed = true;

      if (!element.id) element.id = uniqueId(this.page.ownerDocument, candidate.property);
      const panel: Panel = {
        property: candidate.property,
        min: candidate.min,
        max: candidate.max,
        sash: candidate.sash,
        element,
        direction,
        controller: new AbortController()
      };
      panel.sash.setAttribute("aria-controls", element.id);
      this.registerPanel(panel);
      this.resizeObserver.observe(element);
      resolved.set(panel.sash, panel);
    }

    for (const [sash, panel] of this.panels) {
      if (resolved.has(sash)) continue;
      if (this.drag?.panel === panel) this.finishDrag(true);
      panel.controller.abort();
      this.resizeObserver.unobserve(panel.element);
      this.restoreBase(panel.property);
      if (!sash.hidden) sash.hidden = true;
      sash.removeAttribute("aria-controls");
      this.renderedWidths.delete(panel.property);
      changed = true;
    }

    this.panels.clear();
    for (const [sash, panel] of resolved) this.panels.set(sash, panel);
    if (changed) this.render();
  }

  private registerPanel(panel: Panel): void {
    const { sash, property } = panel;
    const { signal } = panel.controller;

    sash.addEventListener("pointerenter", () => sash.classList.add("hover"), { signal });
    sash.addEventListener("pointerleave", () => sash.classList.remove("hover"), { signal });
    sash.addEventListener("dblclick", () => this.reset(panel), { signal });
    sash.addEventListener("pointerdown", (event) => {
      if ((event.pointerType !== "mouse" && event.pointerType !== "touch") || event.button !== 0 || !event.isPrimary) return;
      event.preventDefault();
      this.finishDrag();
      this.render();
      const startWidth = this.renderedWidths.get(property);
      if (startWidth === undefined) return;

      this.drag = {
        panel,
        pointerId: event.pointerId,
        startX: event.clientX,
        startWidth,
        width: startWidth,
        direction: this.direction(panel)
      };
      sash.setPointerCapture(event.pointerId);
      sash.classList.add("active");
      this.root.classList.add("fluent-resizing");
      this.root.style.setProperty("--fluent-resize-cursor", sash.style.cursor);
    }, { signal });

    sash.addEventListener("pointermove", (event) => {
      if (this.drag?.panel !== panel || this.drag.pointerId !== event.pointerId) return;
      this.drag.width = this.drag.startWidth + (event.clientX - this.drag.startX) * this.drag.direction;
      this.scheduleRender();
    }, { signal });

    const finish = (event: PointerEvent) => {
      if (this.drag?.panel === panel && this.drag.pointerId === event.pointerId) {
        this.finishDrag(event.type === "pointercancel");
      }
    };
    sash.addEventListener("pointerup", finish, { signal });
    sash.addEventListener("pointercancel", finish, { signal });
    sash.addEventListener("lostpointercapture", finish, { signal });
  }

  private persist(): void {
    preferredWidths = { ...this.widths };
    try {
      localStorage.setItem(storageKey, JSON.stringify(this.widths));
    } catch {}
  }

  private reset(panel: Panel): void {
    delete this.widths[panel.property];
    this.persist();
    this.restoreBase(panel.property);
    this.scheduleRender();
  }

  private finishDrag(cancel = false): void {
    const drag = this.drag;
    if (!drag) return;
    this.drag = undefined;
    drag.panel.sash.classList.remove("active");
    this.root.classList.remove("fluent-resizing");
    this.root.style.removeProperty("--fluent-resize-cursor");
    if (drag.panel.sash.hasPointerCapture(drag.pointerId)) {
      drag.panel.sash.releasePointerCapture(drag.pointerId);
    }

    if (!cancel) {
      const { min, max } = this.limits(drag.panel);
      const width = clampWidth(drag.width, min, max);
      if (width !== drag.startWidth) {
        this.widths[drag.panel.property] = width;
        this.persist();
      }
    }
    this.render();
  }

  dispose(): void {
    this.finishDrag();
    this.controller.abort();
    this.resizeObserver.disconnect();
    if (this.frame !== undefined) cancelAnimationFrame(this.frame);
    clearTimeout(this.idleTimer);
    for (const panel of this.panels.values()) {
      panel.controller.abort();
      panel.sash.classList.remove("hover", "active");
      panel.sash.hidden = true;
    }
    this.page.removeAttribute("data-fluent-sash-idle");
  }
}

function initialize(): void {
  activeController?.dispose();
  activeController = undefined;
  const page = document.querySelector<HTMLElement>(".page");
  if (page) activeController = new SashController(page);
}

if (typeof document !== "undefined") {
  document.addEventListener("astro:before-swap", (event) => {
    activeController?.dispose();
    activeController = undefined;
    if (!("newDocument" in event) || !(event.newDocument instanceof Document)) return;

    const properties = new Map(
      [...getSashProperties(document), ...getSashProperties(event.newDocument)].map((setting) => [setting.property, setting])
    );
    applyStoredWidths(event.newDocument.documentElement, [...properties.values()], readWidths(preferredWidths ?? {}));
  });
  document.addEventListener("astro:page-load", initialize);
  initialize();
}