// The data of dummy-dependencies, from its entry point free of core
declare module '@clean-architecture-playground/dummy-dependencies/data' {
  import type { OrderDto, User } from '../orders/data-access/order';

  export const dummyData: {
    readonly orders: readonly OrderDto[];
    readonly users: readonly User[];
  };
}
