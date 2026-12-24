const editingElementKey = "__gcFormsEditingElementId";
const editingElementEvent = "gcforms-edit-element";
const fullScreenReadyEvent = "gcforms-full-screen-edit-ready";

export const requestElementEdit = (elementId: number) => {
  if (typeof window === "undefined") return;
  Reflect.set(window, editingElementKey, elementId);
  window.dispatchEvent(new CustomEvent(editingElementEvent, { detail: { elementId } }));
};

export const waitForFullScreenEdit = (callback: () => void) => {
  const listener = () => {
    window.removeEventListener(fullScreenReadyEvent, listener);
    callback();
  };
  window.addEventListener(fullScreenReadyEvent, listener);
};

export const notifyFullScreenEditReady = () => {
  window.dispatchEvent(new CustomEvent(fullScreenReadyEvent));
};

export const shouldOpenElementEdit = (elementId: number) =>
  typeof window !== "undefined" && Reflect.get(window, editingElementKey) === elementId;

export const clearElementEditRequest = (elementId: number) => {
  if (typeof window === "undefined") return;
  if (shouldOpenElementEdit(elementId)) {
    Reflect.deleteProperty(window, editingElementKey);
  }
};

export const subscribeToElementEditRequest = (elementId: number, handleOpen: () => void) => {
  const listener = (event: Event) => {
    const detail = (event as CustomEvent<{ elementId: number }>).detail;
    if (detail.elementId === elementId) handleOpen();
  };

  window.addEventListener(editingElementEvent, listener);
  return () => window.removeEventListener(editingElementEvent, listener);
};
