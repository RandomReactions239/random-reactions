export function EmptyState({ heading, children }: { heading: string; children?: React.ReactNode }) {
  return (
    <div className="empty">
      <div className="facedown" aria-hidden="true" />
      <div>
        <h2>{heading}</h2>
        {children ? <p>{children}</p> : null}
      </div>
    </div>
  );
}
