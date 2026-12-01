import type { FormFields, FormType } from '../config/formConfig';

export type SubmissionRequest<T extends FormType = FormType> = {
  formType: T;
  fields: FormFields[T];
  sourceUrl: string;
  websiteFax: string;
  requestKey: string;
};

export type SubmissionResult =
  | { ok: true; submissionId: string }
  | { ok: false; code: string };

type ResponseEnvelope = { requestKey?: string; ok?: boolean; submissionId?: string; code?: string };
const CONFIRMATION_CHANNEL = 'genmax-lead-confirmation-v1';
const GOOGLE_OUTPUT_ORIGIN = /^https:\/\/(?:script\.google\.com|(?:[a-z0-9-]+[.-])?script\.googleusercontent\.com)$/;

function readResult(value: unknown, requestKey: string): SubmissionResult | undefined {
  if (!value || typeof value !== 'object') return;
  const result = value as ResponseEnvelope;
  if (result.requestKey !== requestKey) return;
  if (result.ok === true && typeof result.submissionId === 'string' && /^GMX-[a-f\d-]{36}$/i.test(result.submissionId)) {
    return { ok: true, submissionId: result.submissionId };
  }
  if (result.ok === false && typeof result.code === 'string') return { ok: false, code: result.code };
}

function isFrameSource(source: MessageEventSource | null, frame: HTMLIFrameElement) {
  if (!source || !('parent' in source)) return false;
  let sender: Window | null = source;
  while (sender && sender !== window) {
    if (sender === frame.contentWindow) return true;
    const parent: Window = sender.parent;
    if (parent === sender) break;
    sender = parent;
  }
  return false;
}

function postInFrame(url: string, payload: string, requestKey: string): Promise<SubmissionResult> {
  return new Promise((resolve) => {
    const frame = document.createElement('iframe');
    frame.name = `${CONFIRMATION_CHANNEL}-${crypto.randomUUID()}`;
    frame.hidden = true;
    frame.title = 'Form submission confirmation';

    const form = document.createElement('form');
    form.hidden = true;
    form.method = 'post';
    form.action = url;
    form.target = frame.name;
    form.enctype = 'application/x-www-form-urlencoded';

    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = 'payload';
    input.value = payload;
    form.append(input);

    function finish(result: SubmissionResult) {
      window.clearTimeout(timeout);
      window.removeEventListener('message', receive);
      frame.remove();
      form.remove();
      resolve(result);
    }

    function receive(event: MessageEvent) {
      if (!GOOGLE_OUTPUT_ORIGIN.test(event.origin) || !isFrameSource(event.source, frame)) return;
      if (event.data?.channel !== CONFIRMATION_CHANNEL) return;
      const receipt = readResult(event.data.result, requestKey);
      if (receipt) finish(receipt);
    }

    const timeout = window.setTimeout(() => finish({ ok: false, code: 'UNCONFIRMED' }), 20_000);
    window.addEventListener('message', receive);
    document.body.append(frame, form);
    try {
      form.submit();
    } catch {
      finish({ ok: false, code: 'UNCONFIRMED' });
    }
  });
}

export async function submitForm(request: SubmissionRequest): Promise<SubmissionResult> {
  const url = import.meta.env.VITE_GOOGLE_SCRIPT_URL?.trim();
  if (!url || !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) {
    return { ok: false, code: 'NOT_CONFIGURED' };
  }

  const payload = JSON.stringify(request);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      credentials: 'omit',
      redirect: 'follow',
      referrerPolicy: 'no-referrer',
      body: payload,
      signal: AbortSignal.timeout(12_000),
    });
    if (response.ok) {
      const receipt = readResult(await response.json(), request.requestKey);
      if (receipt) return receipt;
    }
  } catch {
    // A blocked or interrupted response can still correspond to a saved lead.
  }

  return postInFrame(url, payload, request.requestKey);
}
