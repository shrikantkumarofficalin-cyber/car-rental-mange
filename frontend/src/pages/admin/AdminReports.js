import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Badge } from '../../components/ui/badge';
import { format } from 'date-fns';
import { api } from '../../lib/api';
import AdminLayout from './AdminLayout';
import { Loader2, TrendingUp, DollarSign, Calendar, Car } from 'lucide-react';

const AdminReports = () => {
  const [reports, setReports] = useState(null);
  const [period, setPeriod] = useState('month');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReports();
  }, [period]);

  const loadReports = async () => {
    setLoading(true);
    try {
      const data = await api.getReports(period);
      setReports(data);
    } catch (error) {
      console.error('Error loading reports:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6" data-testid="admin-reports">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
            <p className="text-muted-foreground">Business analytics and insights</p>
          </div>
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-40" data-testid="period-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="day">Last 24 Hours</SelectItem>
              <SelectItem value="week">Last Week</SelectItem>
              <SelectItem value="month">Last Month</SelectItem>
              <SelectItem value="year">Last Year</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="p-8 text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto" />
          </div>
        ) : reports ? (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center">
                      <DollarSign className="h-6 w-6 text-green-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">${reports.total_revenue.toLocaleString()}</p>
                      <p className="text-muted-foreground text-sm">Total Revenue</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center">
                      <Calendar className="h-6 w-6 text-blue-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{reports.total_bookings}</p>
                      <p className="text-muted-foreground text-sm">Total Bookings</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-purple-500/10 flex items-center justify-center">
                      <TrendingUp className="h-6 w-6 text-purple-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">
                        ${reports.total_bookings > 0 ? Math.round(reports.total_revenue / reports.total_bookings) : 0}
                      </p>
                      <p className="text-muted-foreground text-sm">Avg. Booking Value</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Car Type Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle>Bookings by Car Type</CardTitle>
              </CardHeader>
              <CardContent>
                {Object.keys(reports.car_type_breakdown).length === 0 ? (
                  <p className="text-muted-foreground text-center py-4">No data available</p>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {Object.entries(reports.car_type_breakdown).map(([type, count]) => (
                      <div key={type} className="flex items-center gap-3 p-4 border rounded-lg">
                        <Car className="h-5 w-5 text-primary" />
                        <div>
                          <p className="font-medium">{type}</p>
                          <p className="text-sm text-muted-foreground">{count} bookings</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Bookings */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Bookings in Period</CardTitle>
              </CardHeader>
              <CardContent>
                {reports.bookings.length === 0 ? (
                  <p className="text-muted-foreground text-center py-4">No bookings in this period</p>
                ) : (
                  <div className="space-y-4">
                    {reports.bookings.map((booking) => (
                      <div 
                        key={booking.id} 
                        className="flex items-center justify-between p-4 border rounded-lg"
                      >
                        <div className="flex items-center gap-4">
                          <img 
                            src={booking.car_image} 
                            alt={booking.car_name}
                            className="w-16 h-12 object-cover rounded"
                          />
                          <div>
                            <p className="font-medium">{booking.car_name}</p>
                            <p className="text-sm text-muted-foreground">{booking.user_name}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="font-medium">${booking.total_amount}</p>
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(booking.created_at), 'MMM d, yyyy')}
                            </p>
                          </div>
                          <Badge className={
                            booking.booking_status === 'completed' ? 'bg-green-100 text-green-800' :
                            booking.booking_status === 'approved' ? 'bg-blue-100 text-blue-800' :
                            'bg-gray-100 text-gray-800'
                          }>
                            {booking.booking_status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        ) : null}
      </div>
    </AdminLayout>
  );
};

export default AdminReports;
