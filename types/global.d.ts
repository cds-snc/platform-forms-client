interface Window {
  dataLayer: Array<unknown>;
  useTemplateStore?: {
    setTemplate: (jsonConfig: string) => void;
  };
}
