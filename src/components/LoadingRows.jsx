export default function LoadingRows({ label = "Loading records" }) {
  return (
    <div className="loadingRows" role="status" aria-label={label}>
      <span aria-hidden="true" /><span aria-hidden="true" /><span aria-hidden="true" />
    </div>
  );
}
