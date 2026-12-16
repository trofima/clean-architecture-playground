import deleteIcon from '../static/delete.svg'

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

  return (
    <li
      className={`order-item ${itemData.updating ? 'updating' : ''}`}
      role="button"
      tabIndex={isSkeleton ? -1 : 0}
      onClick={handleOpen}
      onKeyDown={handleKeyDown}
    >
      <div>
        <p>{itemData.userName}</p>
      </div>
      <div>
        <p>{itemData.createdDate}</p>
      </div>
      <div>
        <p>{isSkeleton ? itemData.sum : `$${itemData.sum}`}</p>
      </div>
      <div>
        <p>{itemData.paymentStatus}</p>
      </div>
      <div>
        <p>{itemData.fulfillmentStatus}</p>
      </div>
      <div className="delete-button">
        {!isSkeleton && (
          <button
            type="button"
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
