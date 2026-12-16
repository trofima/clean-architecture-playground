<script setup>
import deleteIcon from '../assets/delete.svg'

const {itemData, isSkeleton, controller} = defineProps({
  itemData: {
    type: Object,
    required: true,
  },
  isSkeleton: {
    type: Boolean,
    default: false,
  },
  controller: {
    type: Object,
    required: true,
  },
})

const handleOpen = () => {
  if (!isSkeleton) controller.open(itemData.id)
}

const handleKeydown = (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    handleOpen()
  }
}

const handleRemove = (event) => {
  event.stopPropagation()
  if (!isSkeleton) controller.remove(itemData.id)
}

const statusTone = (status) =>
  status === 'paid' || status === 'fulfilled' ? 'success' : 'pending'
</script>

<template>
  <li
    class="order-item"
    :class="{updating: itemData.updating, skeleton: isSkeleton}"
    role="button"
    :tabindex="isSkeleton ? -1 : 0"
    @click="handleOpen"
    @keydown="handleKeydown"
  >
    <div class="cell user-cell">
      <span v-if="isSkeleton" class="shimmer bar-lg"></span>
      <span v-else class="user-name">{{ itemData.userName }}</span>
    </div>

    <div class="cell muted tabular">
      <span v-if="isSkeleton" class="shimmer bar-md"></span>
      <template v-else>{{ itemData.createdDate }}</template>
    </div>

    <div class="cell sum tabular">
      <span v-if="isSkeleton" class="shimmer bar-sm"></span>
      <template v-else>${{ itemData.sum }}</template>
    </div>

    <div class="cell">
      <span v-if="isSkeleton" class="shimmer bar-pill"></span>
      <span v-else class="badge" :class="statusTone(itemData.paymentStatus)">
        {{ itemData.paymentStatus }}
      </span>
    </div>

    <div class="cell">
      <span v-if="isSkeleton" class="shimmer bar-pill"></span>
      <span v-else class="badge" :class="statusTone(itemData.fulfillmentStatus)">
        {{ itemData.fulfillmentStatus }}
      </span>
    </div>

    <div class="cell actions">
      <button
        v-if="!isSkeleton"
        type="button"
        class="delete-button"
        aria-label="Delete order"
        :disabled="itemData.updating"
        @click="handleRemove"
      >
        <img :src="deleteIcon" alt="" />
      </button>
    </div>
  </li>
</template>

<style scoped>
.order-item {
  display: grid;
  grid-template-columns: 2.2fr 1.8fr 1.1fr 1.3fr 1.3fr 52px;
  gap: 1rem;
  align-items: center;
  padding: 0.9rem 1.25rem;
  border-top: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  cursor: pointer;
  transition: background-color 0.16s ease, box-shadow 0.16s ease;
  animation: fadeIn 0.15s ease;
}

.order-item:hover:not(.skeleton):not(.updating) {
  background: var(--vue-green-soft);
  box-shadow: inset 3px 0 0 var(--vue-green);
}

.order-item.updating {
  opacity: 0.55;
  background: var(--bg-subtle);
  cursor: progress;
}

.order-item.skeleton {
  cursor: default;
}

.cell {
  min-width: 0;
  font-size: 0.9375rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-name {
  font-weight: 600;
  color: var(--text-primary);
}

.muted {
  color: var(--text-secondary);
  font-size: 0.875rem;
}

.sum {
  font-weight: 600;
  color: var(--text-primary);
}

.tabular {
  font-variant-numeric: tabular-nums;
}

.badge {
  display: inline-flex;
  align-items: center;
  padding: 0.22rem 0.65rem;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  text-transform: capitalize;
  border: 1px solid transparent;
}

.badge.success {
  background: var(--status-success-bg);
  color: var(--status-success-text);
  border-color: var(--status-success-border);
}

.badge.pending {
  background: var(--status-pending-bg);
  color: var(--status-pending-text);
  border-color: var(--status-pending-border);
}

.actions {
  display: flex;
  justify-content: flex-end;
}

.delete-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.delete-button:hover:not(:disabled) {
  background: var(--status-error-bg);
  border-color: var(--status-error-border);
}

.delete-button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.delete-button img {
  width: 18px;
  height: 18px;
  opacity: 0.7;
}

.delete-button:hover:not(:disabled) img {
  opacity: 1;
}

.shimmer {
  display: inline-block;
  height: 0.9rem;
  border-radius: 999px;
  background: linear-gradient(90deg, #eceef3 25%, #f6f7fa 50%, #eceef3 75%);
  background-size: 200% 100%;
  animation: shimmer 1.2s ease-in-out infinite;
}

.bar-lg {
  width: 72%;
}

.bar-md {
  width: 80%;
}

.bar-sm {
  width: 55%;
}

.bar-pill {
  width: 68px;
  height: 1.4rem;
}

@keyframes shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}
</style>
