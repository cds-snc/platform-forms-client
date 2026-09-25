import { FormRecord } from "@gcforms/types";

export interface Answer {
  questionId: number;
  questionEn: string | undefined;
  questionFr: string | undefined;
  answer: string | Array<Answer[]>;
  [key: string]: string | number | Array<Answer[]> | undefined;
}

export interface Submission {
  id: string;
  createdAt: number;
  confirmationCode: string;
  answers: Answer[];
}

export interface FormResponseSubmissions {
  formRecord: FormRecord;
  submissions: Submission[];
}

type JSONValue = string | number | boolean | { [x: string]: JSONValue } | Array<JSONValue>;

interface Translations {
  en: JSONValue;
  fr: JSONValue;
}

const DownloadFormat = {
  HTML: "html",
  CSV: "csv",
  XLSX: "xlsx",
  JSON: "json",
  HTML_ZIPPED: "html-zipped",
  HTML_AGGREGATED: "html-aggregated",
} as const;
type DownloadFormat = (typeof DownloadFormat)[keyof typeof DownloadFormat];

type HtmlResponse = {
  id: string;
  created_at: number;
  html: string;
}[];

type HtmlAggregatedResponse = string;

type HtmlZippedResponse = {
  receipt: string;
  responses: {
    id: string;
    created_at: number;
    html: string;
  }[];
};

type CSVResponse = { receipt: string; responses: string };
type JSONResponse = { receipt: string; responses: object };
