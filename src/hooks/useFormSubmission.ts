import { useRef, useState } from 'react';
import { SUBMISSION_ERROR, type FormFields, type FormType } from '../config/formConfig';
import { submitForm } from '../services/formSubmission';

export function useFormSubmission<T extends FormType>(formType: T) {
  const busy = useRef(false);
  const pending = useRef<{ snapshot: string; key: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState('');
  const [failureCode, setFailureCode] = useState('');

  function clearSubmissionError() {
    setSubmissionError('');
    setFailureCode('');
  }

  async function submit(form: HTMLFormElement, input: FormFields[T]) {
    if (busy.current) return;
    busy.current = true;
    setIsSubmitting(true);
    clearSubmissionError();

    try {
      const fields = Object.fromEntries(Object.entries(input).map(([key, value]) => [key, value.trim()])) as FormFields[T];
      const sourceUrl = window.location.href;
      const websiteFax = String(new FormData(form).get('websiteFax') ?? '');
      const snapshot = JSON.stringify({ fields, sourceUrl, websiteFax });
      if (pending.current?.snapshot !== snapshot) pending.current = { snapshot, key: crypto.randomUUID() };
      const result = await submitForm({ formType, fields, sourceUrl, websiteFax, requestKey: pending.current.key });
      if (result.ok) {
        pending.current = null;
        return result.submissionId;
      }
      setFailureCode(result.code);
    } catch {
      // Keep the same request key when the visitor retries unchanged fields.
    } finally {
      busy.current = false;
      setIsSubmitting(false);
    }
    setSubmissionError(SUBMISSION_ERROR);
  }

  return { submit, isSubmitting, submissionError, failureCode, clearSubmissionError };
}
