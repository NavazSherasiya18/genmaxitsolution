export function SubmissionHoneypot() {
  return (
    <div hidden aria-hidden="true">
      <label>
        Leave this field blank
        <input type="text" name="websiteFax" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}
