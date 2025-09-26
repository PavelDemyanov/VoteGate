import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getQueryFn } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar, User, Eye, RefreshCw, Filter } from "lucide-react";
import { format } from "date-fns";
import { AuditLog } from "@shared/schema";

export function AuditLogViewer() {
  const [limit, setLimit] = useState(50);
  const [offset, setOffset] = useState(0);
  const [filter, setFilter] = useState<{
    entityType?: string;
    entityId?: string;
    userId?: string;
  }>({});

  const { data: auditLogs, isLoading, refetch } = useQuery<AuditLog[]>({
    queryKey: ["/api/admin/audit-logs", { limit, offset, ...filter }],
    queryFn: async () => {
      const params = new URLSearchParams({
        limit: limit.toString(),
        offset: offset.toString(),
      });
      
      if (filter.entityType) params.append('entityType', filter.entityType);
      if (filter.entityId) params.append('entityId', filter.entityId);
      if (filter.userId) params.append('userId', filter.userId);
      
      const url = `/api/admin/audit-logs?${params.toString()}`;
      const res = await fetch(url, { credentials: "include" });
      
      if (!res.ok) {
        throw new Error(`Failed to fetch audit logs: ${res.statusText}`);
      }
      
      return await res.json();
    },
    refetchOnWindowFocus: false,
  });

  const getActionBadgeVariant = (action: string) => {
    if (action.includes("create")) return "default";
    if (action.includes("update")) return "secondary";
    if (action.includes("delete")) return "destructive";
    if (action.includes("view") || action.includes("export")) return "outline";
    return "default";
  };

  const getActionIcon = (action: string) => {
    if (action.includes("view") || action.includes("export")) return <Eye className="h-3 w-3" />;
    if (action.includes("user")) return <User className="h-3 w-3" />;
    return <Calendar className="h-3 w-3" />;
  };

  const formatActionName = (action: string) => {
    const actionMap: Record<string, string> = {
      create_poll: "Создание опроса",
      update_poll: "Изменение опроса",
      delete_poll: "Удаление опроса",
      create_poll_option: "Создание варианта",
      update_poll_option: "Изменение варианта",
      delete_poll_option: "Удаление варианта",
      create_user: "Создание пользователя",
      login_user: "Вход пользователя",
      logout_user: "Выход пользователя",
      export_poll_results: "Экспорт результатов",
      view_audit_log: "Просмотр аудита",
      view_entity_audit_log: "Просмотр аудита объекта",
      view_user_audit_log: "Просмотр аудита пользователя",
    };
    return actionMap[action] || action;
  };

  const formatEntityType = (entityType: string) => {
    const typeMap: Record<string, string> = {
      poll: "Опрос",
      poll_option: "Вариант опроса",
      user: "Пользователь",
      system: "Система",
    };
    return typeMap[entityType] || entityType;
  };

  const renderValueDiff = (oldValues: any, newValues: any) => {
    if (!oldValues && newValues) {
      return (
        <div className="text-sm">
          <span className="text-green-600 font-medium">Создано:</span>
          <pre className="text-xs mt-1 bg-green-50 dark:bg-green-950 p-2 rounded overflow-x-auto">
            {JSON.stringify(newValues, null, 2)}
          </pre>
        </div>
      );
    }

    if (oldValues && newValues) {
      return (
        <div className="text-sm">
          <span className="text-blue-600 font-medium">Изменения:</span>
          {oldValues && (
            <details className="mt-1">
              <summary className="text-xs cursor-pointer text-gray-600 dark:text-gray-400">
                Старые значения
              </summary>
              <pre className="text-xs mt-1 bg-red-50 dark:bg-red-950 p-2 rounded overflow-x-auto">
                {JSON.stringify(oldValues, null, 2)}
              </pre>
            </details>
          )}
          <details className="mt-1">
            <summary className="text-xs cursor-pointer text-gray-600 dark:text-gray-400">
              Новые значения
            </summary>
            <pre className="text-xs mt-1 bg-green-50 dark:bg-green-950 p-2 rounded overflow-x-auto">
              {JSON.stringify(newValues, null, 2)}
            </pre>
          </details>
        </div>
      );
    }

    if (newValues) {
      return (
        <div className="text-sm">
          <span className="text-blue-600 font-medium">Данные:</span>
          <pre className="text-xs mt-1 bg-blue-50 dark:bg-blue-950 p-2 rounded overflow-x-auto">
            {JSON.stringify(newValues, null, 2)}
          </pre>
        </div>
      );
    }

    return null;
  };

  return (
    <Card data-testid="card-audit-log">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Журнал аудита
        </CardTitle>
        
        <div className="flex gap-2 items-center flex-wrap">
          <Select value={limit.toString()} onValueChange={(value) => setLimit(parseInt(value))}>
            <SelectTrigger className="w-24" data-testid="select-limit">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="25">25</SelectItem>
              <SelectItem value="50">50</SelectItem>
              <SelectItem value="100">100</SelectItem>
            </SelectContent>
          </Select>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isLoading}
            data-testid="button-refresh-audit"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            Обновить
          </Button>
          
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOffset(Math.max(0, offset - limit))}
              disabled={offset === 0}
              data-testid="button-prev-page"
            >
              Назад
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOffset(offset + limit)}
              disabled={!auditLogs || auditLogs.length < limit}
              data-testid="button-next-page"
            >
              Вперёд
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="text-center py-8" data-testid="loading-audit">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-2" />
            <p>Загрузка журнала аудита...</p>
          </div>
        ) : !auditLogs || auditLogs.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400" data-testid="empty-audit">
            <Calendar className="h-12 w-12 mx-auto mb-2 opacity-30" />
            <p>Записи аудита не найдены</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table data-testid="table-audit-logs">
              <TableHeader>
                <TableRow>
                  <TableHead>Время</TableHead>
                  <TableHead>Пользователь</TableHead>
                  <TableHead>Действие</TableHead>
                  <TableHead>Тип объекта</TableHead>
                  <TableHead>ID объекта</TableHead>
                  <TableHead>IP адрес</TableHead>
                  <TableHead>Изменения</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditLogs.map((log) => (
                  <TableRow key={log.id} data-testid={`row-audit-${log.id}`}>
                    <TableCell className="font-mono text-sm">
                      {log.createdAt ? format(new Date(log.createdAt), 'dd.MM.yyyy HH:mm:ss') : '—'}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        <span className="font-mono text-sm">{log.userId}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getActionBadgeVariant(log.action)} className="gap-1">
                        {getActionIcon(log.action)}
                        {formatActionName(log.action)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {formatEntityType(log.entityType)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="font-mono text-sm">
                        {log.entityId || '—'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="font-mono text-sm">
                        {log.ipAddress || '—'}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-md">
                      {renderValueDiff(log.oldValues, log.newValues)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}