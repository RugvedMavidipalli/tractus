import styles from './LoadingSkeletons.module.css';

export function ConversationSkeleton() {
  return <div className={styles.message} role="status" aria-label="Loading conversation">
    <div className={`${styles.pulse} ${styles.dot}`} />
    <div className={`${styles.pulse} ${styles.line}`} style={{ width: '72%' }} />
    <div className={`${styles.pulse} ${styles.line}`} style={{ width: '92%' }} />
    <div className={`${styles.pulse} ${styles.line}`} style={{ width: '56%' }} />
  </div>;
}

export function KnowledgeGraphSkeleton() {
  return <div className={styles.graph} role="status" aria-label="Loading knowledge map">
    <span className={`${styles.pulse} ${styles.node}`} style={{ left: '8%', top: '42%' }} />
    <span className={`${styles.pulse} ${styles.node}`} style={{ left: '40%', top: '20%' }} />
    <span className={`${styles.pulse} ${styles.node}`} style={{ left: '40%', top: '62%' }} />
    <span className={`${styles.pulse} ${styles.node}`} style={{ left: '72%', top: '44%' }} />
  </div>;
}
