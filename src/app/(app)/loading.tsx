export default function Loading() {
  return (
    <>
      <div className="view-header">
        <div>
          <h1 style={{ opacity: 0.4 }}>Loading…</h1>
        </div>
      </div>
      <div className="view-body">
        <div className="loading-center">
          <div className="spinner" />
        </div>
      </div>
    </>
  );
}
