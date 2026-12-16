import {
  ChangeDetectionStrategy,
  Component,
  HostBinding,
  HostListener,
  Input,
} from '@angular/core';

export interface OrderListItemViewModel {
  id: string;
  userName: string;
  createdDate: string;
  sum: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  updating: boolean;
}

export interface OrderListItemController {
  open(id: string): void;
  remove(id: string): void;
}

@Component({
  selector: 'li[app-order-list-item]',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './order-list-item.component.html',
  styleUrl: './order-list-item.component.css',
})
export class OrderListItemComponent {
  @Input({ required: true }) itemData!: OrderListItemViewModel;
  @Input({ required: true }) isSkeleton = false;
  @Input({ required: true }) controller!: OrderListItemController;

  @HostBinding('class.order-item') readonly isOrderItem = true;
  @HostBinding('attr.role') readonly role = 'button';

  @HostBinding('class.updating')
  get isUpdating() {
    return this.itemData?.updating ?? false;
  }

  @HostBinding('class.skeleton')
  get skeletonClass() {
    return this.isSkeleton;
  }

  @HostBinding('attr.tabindex')
  get tabIndex() {
    return this.isSkeleton ? -1 : 0;
  }

  @HostListener('click')
  handleOpen() {
    if (!this.isSkeleton) this.controller.open(this.itemData.id);
  }

  @HostListener('keydown', ['$event'])
  handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.handleOpen();
    }
  }

  handleRemove(event: MouseEvent) {
    event.stopPropagation();
    if (!this.isSkeleton) this.controller.remove(this.itemData.id);
  }

  statusTone(status: string): 'success' | 'pending' {
    return status === 'paid' || status === 'fulfilled' ? 'success' : 'pending';
  }
}
