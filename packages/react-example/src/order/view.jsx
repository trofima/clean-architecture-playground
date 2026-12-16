import reactLogo from '../assets/react-logo.svg'
import styles from './view.module.css'

const ReadonlyField = ({id, label, value, tabular = false}) => (
  <div className={styles.field}>
    <label htmlFor={id}>{label}</label>
    <input id={id} value={value} className={tabular ? styles.tabular : undefined} disabled />
  </div>
)

export const OrderView = ({viewModel, controller}) => (
  <main className={styles.page}>
    <header className={styles.brandHeader}>
      <div className={styles.brandTitle}>
        <img src={reactLogo} alt="React logo" className={styles.brandLogo} />
        <div>
          <h1>React Example</h1>
          <p className={styles.subtitle}>Order Details</p>
        </div>
      </div>

      <div className={styles.headerActions}>
        <button
          id="back"
          type="button"
          className={styles.btnSecondary}
          disabled={viewModel.backButton.disabled}
          onClick={controller.close}
        >
          ← {viewModel.backButton.label}
        </button>
        <button
          id="save"
          type="button"
          className={styles.btnPrimary}
          disabled={viewModel.saveButton.disabled}
          onClick={controller.save}
        >
          {viewModel.saveButton.label}
        </button>
      </div>
    </header>

    <section className={styles.orderCard}>
      {viewModel.state === 'content' ? (
        <div id="order-data" className={styles.fadeIn}>
          <div className={styles.cardHeader}>
            <h2>
              Order <span id="order-id" className={styles.orderNumber}>#{viewModel.data.id}</span>
            </h2>
            <span className={styles.sumPill}>${viewModel.data.sum}</span>
          </div>

          <div className={styles.orderParameters}>
            <ReadonlyField id="user-name" label="User Name" value={viewModel.data.user} />
            <ReadonlyField id="sum" label="Sum" value={`$${viewModel.data.sum}`} tabular />
            <ReadonlyField id="created-date" label="Created Date" value={viewModel.data.createdDate} tabular />
            <ReadonlyField id="updated-date" label="Updated Date" value={viewModel.data.updatedDate} tabular />

            <div className={styles.field}>
              <label htmlFor="payment-status">Payment Status</label>
              <select
                id="payment-status"
                name="paymentStatus"
                value={viewModel.data.paymentStatus}
                disabled={viewModel.disabled}
                className={viewModel.fieldErrors.paymentStatus ? styles.invalid : undefined}
                onChange={controller.change}
              >
                <option value="unpaid">Unpaid</option>
                <option value="paid">Paid</option>
              </select>
              {viewModel.fieldErrors.paymentStatus && (
                <p className={styles.fieldError}>
                  {viewModel.fieldErrors.paymentStatus.message}
                </p>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor="fulfillment-status">Fulfillment Status</label>
              <select
                id="fulfillment-status"
                name="fulfillmentStatus"
                value={viewModel.data.fulfillmentStatus}
                disabled={viewModel.disabled}
                className={viewModel.fieldErrors.fulfillmentStatus ? styles.invalid : undefined}
                onChange={controller.change}
              >
                <option value="pending">Pending</option>
                <option value="fulfilled">Fulfilled</option>
              </select>
              {viewModel.fieldErrors.fulfillmentStatus && (
                <p className={styles.fieldError}>
                  {viewModel.fieldErrors.fulfillmentStatus.message}
                </p>
              )}
            </div>

            <div className={`${styles.field} ${styles.spanFull}`}>
              <label htmlFor="shipping-address">Shipping Address</label>
              <input
                id="shipping-address"
                name="shippingAddress"
                type="text"
                value={viewModel.data.shippingAddress}
                disabled={viewModel.disabled}
                className={viewModel.fieldErrors.shippingAddress ? styles.invalid : undefined}
                onChange={controller.change}
              />
              {viewModel.fieldErrors.shippingAddress && (
                <p className={styles.fieldError}>
                  {viewModel.fieldErrors.shippingAddress.message}
                </p>
              )}
            </div>

            <div className={`${styles.field} ${styles.spanFull}`}>
              <label htmlFor="billing-address">Billing Address</label>
              <input id="billing-address" type="text" value={viewModel.data.billingAddress} disabled />
            </div>
          </div>
        </div>
      ) : viewModel.state === 'error' ? (
        <div className={styles.errorState} role="alert">
          <strong>{viewModel.error.title}</strong>
          <p>{viewModel.error.description}</p>
        </div>
      ) : (
        <div className={styles.loadingState} role="status">
          <span className={styles.spinner} aria-hidden="true" />
          <p>Loading order...</p>
        </div>
      )}
    </section>
  </main>
)
