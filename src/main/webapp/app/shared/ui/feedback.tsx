import React from 'react';
import { Button, Modal, ModalBody, ModalFooter, ModalHeader } from 'reactstrap';

export const LoadingRows = ({ rows = 3 }: { rows?: number }) => (
  <div className="sheet placeholder-rows" role="status" aria-label="Loading">
    {Array.from({ length: rows }, (_, i) => (
      <span key={i} />
    ))}
  </div>
);

export const Empty = ({ title, children }: { title: string; children?: React.ReactNode }) => (
  <div className="sheet empty">
    <h3>{title}</h3>
    {children}
  </div>
);

export const LoadFailed = ({ what, onRetry }: { what: string; onRetry: () => unknown }) => (
  <div className="sheet empty" role="alert">
    <h3>We couldn&apos;t load {what}</h3>
    <p>Check your connection, then try again.</p>
    <Button className="btn-quiet" color="" onClick={() => onRetry()}>
      Try again
    </Button>
  </div>
);

interface IConfirmProps {
  title: string;
  children: React.ReactNode;
  confirm: string;
  keep: string;
  busy?: boolean;
  onConfirm: () => unknown;
  onClose: () => void;
}

export const ConfirmDialog = ({ title, children, confirm, keep, busy, onConfirm, onClose }: IConfirmProps) => (
  <Modal isOpen toggle={onClose} centered labelledBy="confirm-title">
    <ModalHeader id="confirm-title" toggle={onClose}>
      {title}
    </ModalHeader>
    <ModalBody>{children}</ModalBody>
    <ModalFooter>
      <Button className="btn-quiet" color="" onClick={onClose}>
        {keep}
      </Button>
      <Button color="danger" onClick={() => onConfirm()} disabled={busy}>
        {confirm}
      </Button>
    </ModalFooter>
  </Modal>
);
