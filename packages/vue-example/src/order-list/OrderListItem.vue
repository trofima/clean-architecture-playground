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
</script>

<template>
  <li
    class="order-item grid-line"
    :class="{updating: itemData.updating}"
    role="button"
    :tabindex="isSkeleton ? -1 : 0"
    @click="handleOpen"
    @keydown="handleKeydown"
  >
    <div>
      <p>{{ itemData.userName }}</p>
    </div>
    <div>
      <p>{{ itemData.createdDate }}</p>
    </div>
    <div>
      <p>{{ isSkeleton ? itemData.sum : `$${itemData.sum}` }}</p>
    </div>
    <div>
      <p>{{ itemData.paymentStatus }}</p>
    </div>
    <div>
      <p>{{ itemData.fulfillmentStatus }}</p>
    </div>
    <div class="delete-button">
      <button
        v-if="!isSkeleton"
        type="button"
        aria-label="Delete order"
        :disabled="itemData.updating"
        @click="handleRemove"
      >
        <img :src="deleteIcon" alt="" />
      </button>
    </div>
  </li>
</template>
