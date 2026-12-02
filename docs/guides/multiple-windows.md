---
title: Multiple windows
---

# Multiple windows

Load the library stylesheet, theme and fonts in each window that displays m3-vue components. Same-origin windows can also display a mounted Vue panel moved there by a layout manager.

## Place overlays in the intended window

Give each independently owned application or panel its own [OverlayHost](../components/overlay-host). In descendant components, call `useOverlays()` during setup. Outside components, use `createOverlayService(host)`. The returned dialog and snackbar functions keep targeting that host when called later, even if keyboard focus has moved to another window.

## Move a mounted panel

Move the triggers, menus, tooltip targets and overlay host together. Library components rebind to the new document automatically. A selector resolves in its trigger's document, and a trigger can only anchor a surface in that document. An active pointer gesture may need to be restarted after a move.

Keep window, document and host controller references out of persisted layout settings. In Electron, the layout manager needs same-origin DOM access to move mounted elements between windows.

## Close a window

When a host unmounts or its document is torn down, pending programmatic dialog and snackbar promises reject. Handle rejection if a panel may close during an action. Closing a browser window does not run Vue unmount hooks. Dispose your own Vue application, listeners and other resources when closing a window you manage. A renderer crash can prevent cleanup and promise handlers from running.
