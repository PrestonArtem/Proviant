import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSession } from '@/components/SessionProvider';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import LoadingSpinner from '@/components/LoadingSpinner';

interface ReportItem {
  item_name: string;
  unit: string;
  total_quantity: number;
}

// Новый интерфейс для сырых данных, получаемых из Supabase
interface RawDataItem {
  item_name: string;
  unit: string;
  quantity: number;
}

const ReportsAnalytics: React.FC = () => {
  const { session } = useSession();
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'7_days' | '30_days' | '365_days'>('7_days');
  const [rawRequestsData, setRawRequestsData] = useState<RawDataItem[]>([]); // Использован RawDataItem[]
  const [rawWriteOffsData, setRawWriteOffsData] = useState<RawDataItem[]>([]); // Использован RawDataItem[]

  const fetchReports = async () => {
    if (!session?.user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const now = new Date();
    let startDate: Date;

    switch (period) {
      case '7_days':
        startDate = new Date(now.setDate(now.getDate() - 7));
        break;
      case '30_days':
        startDate = new Date(now.setMonth(now.getMonth() - 1));
        break;
      case '365_days':
        startDate = new Date(now.setFullYear(now.getFullYear() - 1));
        break;
      default:
        startDate = new Date(now.setDate(now.getDate() - 7));
    }

    const formattedStartDate = startDate.toISOString();

    // Fetch requests data
    const { data: requestsData, error: requestsError } = await supabase
      .from('requests')
      .select('item_name, unit, quantity')
      .gte('created_at', formattedStartDate);

    if (requestsError) {
      console.error('Ошибка при загрузке заявок для отчета:', requestsError);
      toast.error('Ошибка при загрузке данных заявок: ' + requestsError.message);
      setRawRequestsData([]);
    } else {
      setRawRequestsData(requestsData || []);
    }

    // Fetch write-off data
    const { data: writeOffsData, error: writeOffsError } = await supabase
      .from('write_offs')
      .select('item_name, unit, quantity')
      .gte('created_at', formattedStartDate);

    if (writeOffsError) {
      console.error('Ошибка при загрузке списаний для отчета:', writeOffsError);
      toast.error('Ошибка при загрузке данных списаний: ' + writeOffsError.message);
      setRawWriteOffsData([]);
    } else {
      setRawWriteOffsData(writeOffsData || []);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchReports();
  }, [session, period]);

  // Мемоизация агрегированных данных для заявок
  const topRequests = useMemo(() => {
    const aggregatedRequests = rawRequestsData.reduce((acc, req) => {
      const key = `${req.item_name}-${req.unit}`;
      if (!acc[key]) {
        acc[key] = { item_name: req.item_name, unit: req.unit, total_quantity: 0 };
      }
      acc[key].total_quantity += req.quantity;
      return acc;
    }, {} as Record<string, ReportItem>);
    return Object.values(aggregatedRequests).sort((a, b) => b.total_quantity - a.total_quantity);
  }, [rawRequestsData]);

  // Мемоизация агрегированных данных для списаний
  const topWriteOffs = useMemo(() => {
    const aggregatedWriteOffs = rawWriteOffsData.reduce((acc, wo) => {
      const key = `${wo.item_name}-${wo.unit}`;
      if (!acc[key]) {
        acc[key] = { item_name: wo.item_name, unit: wo.unit, total_quantity: 0 };
      }
      acc[key].total_quantity += wo.quantity;
      return acc;
    }, {} as Record<string, ReportItem>);
    return Object.values(aggregatedWriteOffs).sort((a, b) => b.total_quantity - a.total_quantity);
  }, [rawWriteOffsData]);

  const totalRequestEntries = rawRequestsData.length;
  const totalWriteOffEntries = rawWriteOffsData.length;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white">
        <LoadingSpinner />
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white p-4 pt-20">
      <div className="w-full max-w-6xl mx-auto p-8 space-y-8 bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <h2 className="text-3xl font-bold text-center text-gray-900 dark:text-white mb-6">Отчеты и аналитика</h2>

        <div className="flex justify-end mb-6">
          <Select value={period} onValueChange={(value: '7_days' | '30_days' | '365_days') => setPeriod(value)}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Выберите период" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7_days">Последние 7 дней</SelectItem>
              <SelectItem value="30_days">Последние 30 дней</SelectItem>
              <SelectItem value="365_days">Последний год</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Card className="bg-gray-50 dark:bg-gray-700">
            <CardHeader>
              <CardTitle className="text-xl font-semibold text-gray-900 dark:text-white">Общая статистика</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-gray-800 dark:text-gray-200">
              <p>Всего записей заявок за период: <span className="font-bold">{totalRequestEntries}</span></p>
              <p>Всего записей списаний за период: <span className="font-bold">{totalWriteOffEntries}</span></p>
            </CardContent>
          </Card>

          <Card className="bg-gray-50 dark:bg-gray-700">
            <CardHeader>
              <CardTitle className="text-xl font-semibold text-gray-900 dark:text-white">Топ запрашиваемых товаров</CardTitle>
            </CardHeader>
            <CardContent>
              {topRequests.length === 0 ? (
                <p className="text-gray-600 dark:text-gray-400">Нет данных о заявках за выбранный период.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-gray-900 dark:text-white">Товар</TableHead>
                      <TableHead className="text-gray-900 dark:text-white">Количество</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {topRequests.slice(0, 5).map((item, index) => (
                      <TableRow key={index}>
                        <TableCell className="text-gray-800 dark:text-gray-200">{item.item_name}</TableCell>
                        <TableCell className="text-gray-800 dark:text-gray-200">{item.total_quantity} {item.unit}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card className="bg-gray-50 dark:bg-gray-700 md:col-span-2">
            <CardHeader>
              <CardTitle className="text-xl font-semibold text-gray-900 dark:text-white">Топ списываемых товаров</CardTitle>
            </CardHeader>
            <CardContent>
              {topWriteOffs.length === 0 ? (
                <p className="text-gray-600 dark:text-gray-400">Нет данных о списаниях за выбранный период.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-gray-900 dark:text-white">Товар</TableHead>
                      <TableHead className="text-gray-900 dark:text-white">Количество</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {topWriteOffs.slice(0, 5).map((item, index) => (
                      <TableRow key={index}>
                        <TableCell className="text-gray-800 dark:text-gray-200">{item.item_name}</TableCell>
                        <TableCell className="text-gray-800 dark:text-gray-200">{item.total_quantity} {item.unit}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ReportsAnalytics;