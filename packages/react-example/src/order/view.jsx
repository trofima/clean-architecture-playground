import './view.css'

export const OrderView = ({viewModel, controller}) => (
  <div className="order-page">
    <header>
      <button
        id="back"
        type="button"
        disabled={viewModel.backButton.disabled}
        onClick={controller.close}
      >
        {viewModel.backButton.label}
      </button>
      <button
        id="save"
        type="button"
        disabled={viewModel.saveButton.disabled}
        onClick={controller.save}
      >
        {viewModel.saveButton.label}
      </button>
    </header>

    {viewModel.state === 'content' ? (
      <div id="order-data">
        <div className="title">
          Order <span id="order-id">#{viewModel.data.id}</span>
        </div>
        <div className="order-parameters">
          <div>
            <label htmlFor="user-name">User Name</label>
            <input id="user-name" value={viewModel.data.user} disabled />
          </div>
          <div>
            <label htmlFor="sum">Sum</label>
            <input id="sum" value={`$${viewModel.data.sum}`} disabled />
          </div>
          <div>
            <label htmlFor="created-date">Created Date</label>
            <input id="created-date" value={viewModel.data.createdDate} disabled />
          </div>
          <div>
            <label htmlFor="updated-date">Updated Date</label>
            <input id="updated-date" value={viewModel.data.updatedDate} disabled />
          </div>
          <div>
            <label htmlFor="payment-status">Payment Status</label>
            <select
              id="payment-status"
              name="paymentStatus"
              value={viewModel.data.paymentStatus}
              disabled={viewModel.disabled}
              onChange={controller.change}
            >
              <option value="unpaid">Unpaid</option>
              <option value="paid">Paid</option>
            </select>
            {viewModel.fieldErrors.paymentStatus && (
              <p className="field-error">{viewModel.fieldErrors.paymentStatus.message}</p>
            )}
          </div>
          <div>
            <label htmlFor="fulfillment-status">Fulfillment Status</label>
            <select
              id="fulfillment-status"
              name="fulfillmentStatus"
              value={viewModel.data.fulfillmentStatus}
              disabled={viewModel.disabled}
              onChange={controller.change}
            >
              <option value="pending">Pending</option>
              <option value="fulfilled">Fulfilled</option>
            </select>
            {viewModel.fieldErrors.fulfillmentStatus && (
              <p className="field-error">{viewModel.fieldErrors.fulfillmentStatus.message}</p>
            )}
          </div>
          <div>
            <label htmlFor="shipping-address">Shipping Address</label>
            <input
              id="shipping-address"
              name="shippingAddress"
              type="text"
              value={viewModel.data.shippingAddress}
              disabled={viewModel.disabled}
              onChange={controller.change}
            />
            {viewModel.fieldErrors.shippingAddress && (
              <p className="field-error">{viewModel.fieldErrors.shippingAddress.message}</p>
            )}
          </div>
          <div>
            <label htmlFor="billing-address">Billing Address</label>
            <input id="billing-address" type="text" value={viewModel.data.billingAddress} disabled />
          </div>
        </div>
      </div>
    ) : viewModel.state === 'error' ? (
      <div className="error-state" role="alert">
        <strong>{viewModel.error.title}</strong>
        <p>{viewModel.error.description}</p>
      </div>
    ) : (
      <div className="loading-state" role="status">
        <p>Loading order...</p>
      </div>
    )}
  </div>
)
