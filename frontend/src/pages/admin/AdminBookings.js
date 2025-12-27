import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../../components/ui/dropdown-menu';
import { format } from 'date-fns';
import { api } from '../../lib/api';
import AdminLayout from './AdminLayout';
import { toast } from 'sonner';
import { Loader2, MoreHorizontal, Check, X, Clock, DollarSign } from 'lucide-react';

const AdminBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    loadBookings();
  }, [statusFilter]);

  const loadBookings = async () => {
    setLoading(true);
    try {
      const data = await api.getAllBookings(statusFilter || undefined);
      setBookings(data);
    } catch (error) {
      console.error('Error loading bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (bookingId, status) => {
    try {
      await api.updateBookingStatus(bookingId, status);
      toast.success(`Booking ${status}`);
      loadBookings();
    } catch (error) {
      toast.error('Failed to update booking status');
    }
  };

  const handlePaymentUpdate = async (bookingId, status) => {
    try {
      await api.updatePaymentStatus(bookingId, status);
      toast.success(`Payment marked as ${status}`);
      loadBookings();
    } catch (error) {
      toast.error('Failed to update payment status');
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      approved: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100',
      pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100',
      rejected: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100',
      cancelled: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100',
      completed: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100'
    };
    return styles[status] || '';
  };

  const getPaymentBadge = (status) => {
    const styles = {
      paid: 'bg-green-100 text-green-800',
      pending: 'bg-yellow-100 text-yellow-800',
      refunded: 'bg-purple-100 text-purple-800'
    };
    return styles[status] || '';
  };

  return (
    <AdminLayout>
      <div className="space-y-6" data-testid="admin-bookings">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Bookings</h1>
            <p className="text-muted-foreground">Manage customer bookings</p>
          </div>
          <div className="flex items-center gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40" data-testid="status-filter">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-8 text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Booking</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Dates</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Payment</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bookings.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                          No bookings found
                        </TableCell>
                      </TableRow>
                    ) : (
                      bookings.map((booking) => (
                        <TableRow key={booking.id} data-testid={`booking-row-${booking.id}`}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <img 
                                src={booking.car_image} 
                                alt={booking.car_name}
                                className="w-16 h-12 object-cover rounded"
                              />
                              <div>
                                <p className="font-medium">{booking.car_name}</p>
                                <p className="text-xs text-muted-foreground">
                                  ID: {booking.id.slice(0, 8)}...
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{booking.user_name}</p>
                              <p className="text-sm text-muted-foreground">{booking.user_email}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              <p>{format(new Date(booking.start_date), 'MMM d, yyyy')}</p>
                              <p className="text-muted-foreground">to {format(new Date(booking.end_date), 'MMM d, yyyy')}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">${booking.total_amount}</p>
                              <p className="text-xs text-muted-foreground">{booking.total_days} days</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge className={getStatusBadge(booking.booking_status)}>
                              {booking.booking_status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className={getPaymentBadge(booking.payment_status)}>
                              {booking.payment_status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" data-testid={`booking-actions-${booking.id}`}>
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {booking.booking_status === 'pending' && (
                                  <>
                                    <DropdownMenuItem 
                                      onClick={() => handleStatusUpdate(booking.id, 'approved')}
                                      className="text-green-600"
                                    >
                                      <Check className="h-4 w-4 mr-2" /> Approve
                                    </DropdownMenuItem>
                                    <DropdownMenuItem 
                                      onClick={() => handleStatusUpdate(booking.id, 'rejected')}
                                      className="text-red-600"
                                    >
                                      <X className="h-4 w-4 mr-2" /> Reject
                                    </DropdownMenuItem>
                                  </>
                                )}
                                {booking.booking_status === 'approved' && (
                                  <DropdownMenuItem 
                                    onClick={() => handleStatusUpdate(booking.id, 'completed')}
                                    className="text-blue-600"
                                  >
                                    <Check className="h-4 w-4 mr-2" /> Mark Completed
                                  </DropdownMenuItem>
                                )}
                                {booking.payment_status === 'pending' && (
                                  <DropdownMenuItem 
                                    onClick={() => handlePaymentUpdate(booking.id, 'paid')}
                                    className="text-green-600"
                                  >
                                    <DollarSign className="h-4 w-4 mr-2" /> Mark as Paid
                                  </DropdownMenuItem>
                                )}
                                {booking.payment_status === 'paid' && (
                                  <DropdownMenuItem 
                                    onClick={() => handlePaymentUpdate(booking.id, 'refunded')}
                                    className="text-purple-600"
                                  >
                                    <DollarSign className="h-4 w-4 mr-2" /> Refund
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AdminBookings;
