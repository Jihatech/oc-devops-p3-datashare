interface AlertProps {
  kind?: 'error' | 'success' | 'info';
  children: React.ReactNode;
}

/** Message accessible : rôle "alert" pour les erreurs, "status" sinon. */
export default function Alert({ kind = 'info', children }: AlertProps) {
  const role = kind === 'error' ? 'alert' : 'status';
  return (
    <div className={`alert alert-${kind}`} role={role} aria-live={kind === 'error' ? 'assertive' : 'polite'}>
      {children}
    </div>
  );
}
