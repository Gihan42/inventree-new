import { t } from '@lingui/core/macro';
import { useCallback, useMemo, useState, useEffect } from 'react';
import { IconEdit } from '@tabler/icons-react';
import { Anchor, Badge } from '@mantine/core';

import { ApiEndpoints } from '@lib/enums/ApiEndpoints';
import { ModelType } from '@lib/enums/ModelType';
import { UserRoles } from '@lib/enums/Roles';
import { apiUrl } from '@lib/functions/Api';
import useTable from '@lib/hooks/UseTable';
import type { TableColumn } from '@lib/types/Tables';
import type { TableFilter } from '@lib/types/Filters';
import { formatDate } from '../../defaults/formatters';
import { getDetailUrl } from '@lib/functions/Navigation';
import { useSalesOrderAllocationReturnQtyFields } from '../../forms/SalesOrderForms';
import { useEditApiFormModal } from '../../hooks/UseForm';
import { useUserState } from '../../states/UserState';
import { InvenTreeTable } from '../InvenTreeTable';
import { PartColumn, DateColumn } from '../ColumnRenderers';
import { type RowAction } from '@lib/components/RowActions';

export default function ReturnOrderHistoryTable({
  returnOrderId,
  showOrderInfo = true
}: Readonly<{
  returnOrderId?: number;
  showOrderInfo?: boolean;
}>) {
  const table = useTable(
    !!returnOrderId ? `return-order-history-${returnOrderId}` : 'return-order-history-global'
  );

  const user = useUserState();
  const canUpdateReturnQty = user.hasChangeRole(UserRoles.return_order);

  const [selectedAllocation, setSelectedAllocation] = useState<any>({});
  const [shouldOpenModal, setShouldOpenModal] = useState<boolean>(false);

  useEffect(() => {
    const handleRefresh = () => {
      table.refreshTable();
    };
    window.addEventListener('refresh-shipment-data', handleRefresh);
    return () => {
      window.removeEventListener('refresh-shipment-data', handleRefresh);
    };
  }, [table]);

  const returnQtyFields = useSalesOrderAllocationReturnQtyFields({
    customerId: selectedAllocation?.customer_detail?.pk || selectedAllocation?.order_detail?.customer
  });

  const editReturnQty = useEditApiFormModal({
    url: ApiEndpoints.sales_order_allocation_list,
    pk: selectedAllocation.pk,
    fields: returnQtyFields,
    title: t`Update Return Quantity`,
    table: table,
    onFormSuccess: () => {
      table.refreshTable();
      window.dispatchEvent(new CustomEvent('refresh-shipment-data'));
    },
    onClose: () => {
      setSelectedAllocation({});
    }
  });

  useEffect(() => {
    if (shouldOpenModal && selectedAllocation?.pk) {
      editReturnQty.open();
      setShouldOpenModal(false);
    }
  }, [selectedAllocation, shouldOpenModal, editReturnQty]);

  const tableFilters: TableFilter[] = useMemo(() => {
    const filters: TableFilter[] = [
      {
        name: 'start_date',
        label: t`Shipment Date (Min)`,
        description: t`Filter by shipment start date`,
        type: 'date'
      },
      {
        name: 'end_date',
        label: t`Shipment Date (Max)`,
        description: t`Filter by shipment end date`,
        type: 'date'
      },
      {
        name: 'customer',
        label: t`Customer`,
        description: t`Filter by customer`,
        type: 'api',
        apiUrl: apiUrl(ApiEndpoints.company_list),
        model: ModelType.company,
        modelRenderer: (instance: any) => instance.name
      }
    ];

    if (!returnOrderId) {
      filters.push(
        {
          name: 'return_order',
          label: t`Return Order`,
          description: t`Filter by return order`,
          type: 'api',
          apiUrl: apiUrl(ApiEndpoints.return_order_list),
          model: ModelType.returnorder,
          modelRenderer: (instance: any) => instance.reference
        }
      );
    }

    filters.push(
      {
        name: 'shipment',
        label: t`Shipment`,
        description: t`Filter by shipment`,
        type: 'api',
        apiUrl: apiUrl(ApiEndpoints.sales_order_shipment_list),
        model: ModelType.salesordershipment,
        modelRenderer: (instance: any) => instance.reference
      },
      {
        name: 'part',
        label: t`Part`,
        description: t`Filter by allocated part`,
        type: 'api',
        apiUrl: apiUrl(ApiEndpoints.part_list),
        model: ModelType.part,
        modelRenderer: (instance: any) => instance.name
      },
      {
        name: 'shop',
        label: t`Shop`,
        description: t`Filter by shop`,
        type: 'api',
        apiUrl: apiUrl(ApiEndpoints.sales_order_shipment_shop_list),
        model: ModelType.salesordershipmentshop,
        modelRenderer: (instance: any) => instance.name
      }
    );

    return filters;
  }, [returnOrderId]);

  const tableColumns: TableColumn[] = useMemo(() => {
    const columns: TableColumn[] = [
      {
        accessor: 'return_order_detail.reference',
        title: t`Return Order`,
        sortable: true,
        render: (record: any) => record.return_order_detail ? (
          <Anchor href={getDetailUrl(ModelType.returnorder, record.return_order)}>
            {record.return_order_detail.reference}
          </Anchor>
        ) : '---'
      },
      DateColumn({
        accessor: 'return_order_detail.creation_date',
        title: t`Return Order Date`,
        sortable: true
      }),
      {
        accessor: 'customer_detail.name',
        title: t`Customer`,
        sortable: true,
        render: (record: any) => record.customer_detail?.name || '---'
      },
      {
        accessor: 'shipment_detail.reference',
        title: t`Shipment`,
        sortable: true,
        render: (record: any) => record.shipment_detail ? (
          <Anchor href={getDetailUrl(ModelType.salesordershipment, record.shipment)}>
            {record.shipment_detail.reference}
          </Anchor>
        ) : '---'
      },
      PartColumn({ accessor: 'part_detail', title: t`Part Name` }),
      {
        accessor: 'shop_detail.name',
        title: t`Shop Name`,
        sortable: true,
        render: (record: any) => record.shop_detail?.name || '---'
      },
      {
        accessor: 'shop_detail.address',
        title: t`Shop Address`,
        sortable: false,
        render: (record: any) => record.shop_detail?.address || '---'
      },
      {
        accessor: 'shop_detail.contact_name',
        title: t`Contact Person`,
        sortable: false,
        render: (record: any) => record.shop_detail?.contact_name || '---'
      },
      {
        accessor: 'shop_detail.contact_phone',
        title: t`Contact Phone`,
        sortable: false,
        render: (record: any) => record.shop_detail?.contact_phone || '---'
      },
      {
        accessor: 'quantity',
        title: t`Assigned Qty`,
        sortable: true
      },
      {
        accessor: 'return_qty',
        title: t`Return Qty`,
        sortable: true
      },
      {
        accessor: 'actual_returned_qty',
        title: t`Actual Returned Qty`,
        sortable: true
      },
      {
        accessor: 'actual_qty',
        title: t`Actual Qty`,
        sortable: false,
        render: (record: any) => {
          const actual = record.quantity - (record.actual_returned_qty || 0);
          return actual;
        }
      },
      {
        accessor: 'part_detail.total_in_stock',
        title: t`Realtime Stock`,
        sortable: false,
        render: (record: any) => record.part_detail?.total_in_stock ?? '0'
      },
      {
        accessor: 'variance',
        title: t`Variance`,
        sortable: false,
        render: (record: any) => {
          const variance = (record.actual_returned_qty || 0) - (record.return_qty || 0);
          const color = variance < 0 ? 'red' : variance > 0 ? 'teal' : 'gray';
          return (
            <Badge color={color} variant="light">
              {variance > 0 ? `+${variance}` : variance}
            </Badge>
          );
        }
      }
    ];

    if (showOrderInfo) {
      columns.unshift({
        accessor: 'order_detail.reference',
        title: t`Sales Order`,
        sortable: true,
        render: (record: any) => record.order_detail ? (
          <Anchor href={getDetailUrl(ModelType.salesorder, record.order)}>
            {record.order_detail.reference}
          </Anchor>
        ) : '---'
      });
    }

    return columns;
  }, [showOrderInfo]);

  const rowActions = useCallback(
    (record: any): RowAction[] => {
      return [
        {
          title: t`Update Return Qty`,
          tooltip: canUpdateReturnQty
            ? t`Update the quantity returned by the shop`
            : t`You do not have permission to update return quantities`,
          icon: <IconEdit />,
          hidden: !canUpdateReturnQty,
          onClick: () => {
            setSelectedAllocation(record);
            setShouldOpenModal(true);
          }
        }
      ];
    },
    [canUpdateReturnQty]
  );

  return (
    <>
      {editReturnQty.modal}
      <InvenTreeTable
        url={apiUrl(ApiEndpoints.sales_order_allocation_list)}
        tableState={table}
        columns={tableColumns}
        props={{
          params: {
            has_return_order: true,
            return_order: returnOrderId,
            part_detail: true,
            item_detail: true,
            order_detail: true,
            shipment_detail: true,
            shop_detail: true,
            customer_detail: true,
            return_order_detail: true
          },
          tableFilters: tableFilters,
          rowActions: rowActions,
          enableSelection: false,
          enableSearch: true,
          enableFilters: true
        }}
      />
    </>
  );
}
