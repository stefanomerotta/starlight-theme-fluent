---
title: Sidebar Filter
---

Use **Filter by title** above the sidebar navigation to find pages by their displayed titles. The filter narrows the sidebar as you type without searching the page content or leaving the current page.

The filter is controlled by `features.sidebarFilter`, which defaults to `true`. Set it to `false` to disable it; see [Customization: Theme options](/start-here/customization/#theme-options) for the configuration reference.

![The sidebar filter narrowing page titles, showing no matches, and clearing the search](/sidebar-filter.gif)

## Matching titles

The filter matches text anywhere in a title, ignoring letter case and leading or trailing whitespace. Nonmatching pages and empty groups are hidden; groups containing matches open automatically. If no page title matches, the sidebar displays **No matching titles**.

## Clear the filter

Select the clear button in the field or press Escape while the field is focused. Clearing the filter restores all entries and returns sidebar groups to their previous open or closed states.

On smaller screens, open the navigation menu to use the same filter in the mobile sidebar.