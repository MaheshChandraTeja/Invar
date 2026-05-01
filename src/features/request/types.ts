export type HttpMethod =
  | "GET"
  | "POST"
  | "PUT"
  | "PATCH"
  | "DELETE"
  | "HEAD"
  | "OPTIONS";

export const HTTP_METHODS: HttpMethod[] = [
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "HEAD",
  "OPTIONS",
];

export type BodyKind =
  | "None"
  | "JSON"
  | "Text"
  | "Form"
  | "Multipart"
  | "GraphQL"
  | "Binary";

export type KV = { key: string; value: string; enabled?: boolean };
export type AuthKind = "None" | "Bearer" | "Basic" | "APIKey";
export type AuthConfig =
  | { kind: "None" }
  | { kind: "Bearer"; token: string }
  | { kind: "Basic"; username: string; password: string }
  | { kind: "APIKey"; location: "Header" | "Query"; name: string; value: string };


export type RawBody = { contentType: string; text: string };
export type MultipartFile = {
  id: string;
  field: string;
  fileName?: string;
  contentType?: string;
  base64?: string;
  enabled?: boolean;
};

export type MultipartBody = {
  fields: KV[];
  files: MultipartFile[];
};

export type GraphQLBody = {
  query: string;
  variables: string;
};

export type BinaryBody = {
  fileName?: string;
  contentType?: string;
  base64?: string;
};

export type ProxyCfg =
  | { kind: "env" }
  | { kind: "custom"; url: string };

export type MtlsCfg = {
  caPem?: string;
  clientCertPem?: string;
  clientKeyPem?: string;
};

export type RequestInput = {
  method: HttpMethod;
  url: string;
  headers: KV[];
  params: KV[];
  bodyKind: BodyKind;
  body: string | null;

  raw?: RawBody;
  form?: KV[];
  multipart?: MultipartBody;
  graphql?: GraphQLBody;
  binary?: BinaryBody;
  auth?: AuthConfig;

  timeoutMs?: number;
  followRedirects?: boolean;
  maxPreviewBytes?: number;

  proxy?: ProxyCfg;
  mtls?: MtlsCfg;
  useCookieJar?: boolean;
  cookieScope?: string;
  pinSpkiSha256?: string[];
  requestId?: string;
};

export type ResponseOutput = {
  ok: boolean;
  status: number;
  statusText: string;
  durationMs: number;
  sizeBytes: number;
  headers: KV[];
  body: string;
  error?: string | null;

  bodyTruncated?: boolean;
  bodyPath?: string | null;
  httpVersion?: string;
};
