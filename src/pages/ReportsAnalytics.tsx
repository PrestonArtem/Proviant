import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSession } from '@/components/SessionProvider';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import LoadingSpinner from '@/components/LoadingSpinner';
import { BarChart2, ListOrdered, MinusCircle } from 'lucide-react';

interface ReportItem {
  item_name: string;
  unit: string;
  total_quantity: number;
}

const ReportsAnalytics: React.FC = () => {
  const { session, selectedEstablishmentId } = useSession();
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'7_days' | '30_days' | '365_days'>('7_days');
  const [section, setSection] = useState<string>('Кухня'); // Новый стейт для выбора раздела
  const [topRequests, setTopRequests] = useState<ReportItem[]>([]);
  const [topWriteOffs, setTopWriteOffs] = useState<ReportItem[]>([]);
  const [totalRequestEntries, setTotalRequestEntries] = useState(0);
  const [totalWriteOffEntries, setTotalWriteOffEntries] = useState(0);

  const fetchReports = async () => {
    if (!session?.user || !selectedEstablishmentId) {
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      // Fetch aggregated requests
      console.log(`Fetching top requests for period: ${period}, establishment: ${selectedEstablishmentId}, section: ${section}`);
      const { data: requestsData, error: requestsError } = await supabase.functions.invoke('get-top-requests', {
        body: { period, establishment_id: selectedEstablishmentId, section: section },
      });

      if (requestsError) {
        console.error('Ошибка при загрузке агрегированных заявок:', requestsError);
        toast.error('Ошибка при загрузке данных заявок: ' + requestsError.message);
        setTopRequests([]);
      } else {
        console.log('Top requests data received:', requestsData);
        setTopRequests(requestsData as ReportItem[] || []);
      }

      // Fetch aggregated write-offs
      console.log(`Fetching top write-offs for period: ${period}, establishment: ${selectedEstablishmentId}, section: ${section}`);
      const { data: writeOffsData, error: writeOffsError } = await supabase.functions.invoke('get-top-write-offs', {
        body: { period, establishment_id: selectedEstablishmentId, section: section },
      });

      if (writeOffsError) {
        console.error('Ошибка при загрузке агрегированных списаний:', writeOffsError);
        toast.error('Ошибка при загрузке данных списаний: ' + writeOffsError.message);
        setTopWriteOffs([]);
      } else {
        console.log('Top write-offs data received:', writeOffsData);
        setTopWriteOffs(writeOffsData as ReportItem[] || []);
      }

      // Fetch total entries (still client-side for simplicity, could be another Edge Function)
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

      console.log(`Fetching total requests count from: ${formattedStartDate} for section: ${section}`);
      const { count: requestsCount, error: countRequestsError } = await supabase
        .from('requests')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', formattedStartDate)
        .eq('establishment_id', selectedEstablishmentId)
        .eq('section', section);

      if (countRequestsError) {
        console.error('Error fetching requests count:', countRequestsError);
        setTotalRequestEntries(0);
      } else {
        console.log('Total requests count:', requestsCount);
        setTotalRequestEntries(requestsCount || 0);
      }

      console.log(`Fetching total write-offs count from: ${formattedStartDate} for section: ${section}`);
      const { count: writeOffsCount, error: countWriteOffsError } = await supabase
        .from('write_offs')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', formattedStartDate)
        .eq('establishment_id', selectedEstablishmentId)
        .eq('section', section);

      if (countWriteOffsError) {
        console.error('Error fetching write-offs count:', countWriteOffsError);
        setTotalWriteOffEntries(0);
      } else {
        console.log('Total write-offs count:', writeOffsCount);
        setTotalWriteOffEntries(writeOffsCount || 0);
      }

    } catch (error: any) {
      console.error('Произошла непредвиденная ошибка при загрузке отчетов:', error);
      toast.error('Произошла непредвиденная ошибка при загрузке отчетов: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [session, period, selectedEstablishmentId, section]); // Добавлена зависимость от section

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white">
        <LoadingSpinner />
      </div>
    );
  }

  if (!session) {
    return null; // SessionProvider will handle redirection
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white p-4 pt-20">
      <div className="w-full max-w-6xl mx-auto p-8 space-y-8 bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <h2 className="text-3xl font-bold text-center text-gray-900 dark:text-white mb-6">Отчеты и аналитика</h2>

        <div className="flex flex-col md:flex-row justify-end gap-4 mb-6">
          <Select value={period} onValueChange={(value: '7_days' | '30_days' | '365_days') => setPeriod(value)}>
            <SelectTrigger className="w-full md:w-[180px]">
              <SelectValue placeholder="Выберите период" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7_days">Последние 7 дней</SelectItem>
              <SelectItem value="30_days">Последние 30 дней</SelectItem>
              <SelectItem value="365_days">Последний год</SelectItem>
            </SelectContent>
          </Select>
          <Select value={section} onValueChange={(value: string) => setSection(value)}>
            <SelectTrigger className="w-full md:w-[180px]">
              <SelectValue placeholder="Выберите раздел" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Кухня">Кухня</SelectItem>
              <SelectItem value="Бар">Бар</SelectItem>
              <SelectItem value="Хоз. товары">Хоз. товары</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Card className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-lg">
            <CardHeader className="flex flex-row items-center space-x-2 pb-2">
              <BarChart2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <CardTitle className="text-xl font-semibold text-gray-900 dark:text-white">Общая статистика</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-gray-800 dark:text-gray-200">
              <p>Всего записей заявок за период: <span className="font-bold">{totalRequestEntries}</span></p>
              <p>Всего записей списаний за период: <span className="font-bold">{totalWriteOffEntries}</span></p>
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-lg">
            <CardHeader className="flex flex-row items-center space-x-2 pb-2">
              <ListOrdered className="h-5 w-5 text-blue-600 dark:text-blue-400" />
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

          <Card className="bg-white dark:bg-gray-800 md:col-span-2 border border-gray-200 dark:border-gray-700 shadow-lg">
            <CardHeader className="flex flex-row items-center space-x-2 pb-2">
              <MinusCircle className="h-5 w-5 text-blue-600 dark:text-blue-400" />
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