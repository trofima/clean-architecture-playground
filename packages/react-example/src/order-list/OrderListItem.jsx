import deleteIcon from '../assets/delete.svg'
import styles from './OrderListItem.module.css'

const statusTone = (status) =>
  status === 'paid' || status === 'fulfilled' ? styles.success : styles.pending

export const OrderListItem = ({itemData, isSkeleton, controller}) => {
  const handleOpen = () => {
    if (!isSkeleton) controller.open(itemData.id)
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      handleOpen()
    }
  }

  const handleRemove = (event) => {
    event.stopPropagation()
    if (!isSkeleton) controller.remove(itemData.id)
  }

  const itemClasses = [
    styles.orderItem,
    itemData.updating ? styles.updating : '',
    isSkeleton ? styles.skeleton : '',
  ].filter(Boolean).join(' ')

  return (
    <li
      className={itemClasses}
      role="button"
      tabIndex={isSkeleton ? -1 : 0}
      onClick={handleOpen}
      onKeyDown={handleKeyDown}
    >
      <div className={styles.cell}>
        {isSkeleton
          ? <span className={`${styles.shimmer} ${styles.barLg}`} />
          : <span className={styles.userName}>{itemData.userName}</span>}
      </div>

      <div className={`${styles.cell} ${styles.muted} ${styles.tabular}`}>
        {isSkeleton
          ? <span className={`${styles.shimmer} ${styles.barMd}`} />
          : itemData.createdDate}
      </div>

      <div className={`${styles.cell} ${styles.sum} ${styles.tabular}`}>
        {isSkeleton
          ? <span className={`${styles.shimmer} ${styles.barSm}`} />
          : `$${itemData.sum}`}
      </div>

      <div className={styles.cell}>
        {isSkeleton
          ? <span className={`${styles.shimmer} ${styles.barPill}`} />
          : (
            <span className={`${styles.badge} ${statusTone(itemData.paymentStatus)}`}>
              {itemData.paymentStatus}
            </span>
          )}
      </div>

      <div className={styles.cell}>
        {isSkeleton
          ? <span className={`${styles.shimmer} ${styles.barPill}`} />
          : (
            <span className={`${styles.badge} ${statusTone(itemData.fulfillmentStatus)}`}>
              {itemData.fulfillmentStatus}
            </span>
          )}
      </div>

      <div className={`${styles.cell} ${styles.actions}`}>
        {!isSkeleton && (
          <button
            type="button"
            className={styles.deleteButton}
            aria-label="Delete order"
            disabled={itemData.updating}
            onClick={handleRemove}
          >
            <img src={deleteIcon} alt="" />
          </button>
        )}
      </div>
    </li>
  )
}
