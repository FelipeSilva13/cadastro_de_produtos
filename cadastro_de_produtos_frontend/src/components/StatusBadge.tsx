import { STATUS_COLOR, STATUS_LABEL } from '../lib/format';
import type { OrderStatus } from '../types/sales';

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${STATUS_COLOR[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}
