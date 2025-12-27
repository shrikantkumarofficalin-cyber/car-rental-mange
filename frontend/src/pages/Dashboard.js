import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Separator } from '../components/ui/separator';
import { format } from 'date-fns';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import { toast } from 'sonner';
import { 
  Car, Calendar, MapPin, Upload, X, Eye, 
  CheckCircle, Clock, XCircle, AlertCircle, Loader2 
} from 'lucide-react';

const Dashboard = () => {
  const { user, updateUser } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadBookings();
  }, []);

  const loadBookings = async () => {
    try {
      const data = await api.getMyBookings();
      setBookings(data);
    } catch (error) {
      console.error('Error loading bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    
    try {
      await api.cancelBooking(bookingId);
      toast.success('Booking cancelled successfully');
      loadBookings();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to cancel booking');
    }
  };

  const handleLicenseUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB');
      return;
    }

    setUploading(true);
    try {
      const result = await api.uploadLicense(file);
      updateUser({ license_image: result.license_image });
      toast.success('License uploaded successfully');
    } catch (error) {
      toast.error('Failed to upload license');
    } finally {
      setUploading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'approved': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'pending': return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'rejected': return <XCircle className="h-4 w-4 text-red-500" />;
      case 'cancelled': return <X className="h-4 w-4 text-gray-500" />;
      case 'completed': return <CheckCircle className="h-4 w-4 text-blue-500" />;
      default: return <AlertCircle className="h-4 w-4" />;
    }
  };

  const getStatusBadge = (status) => {
    const variants = {
      approved: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100',
      pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100',
      rejected: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100',
      cancelled: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100',
      completed: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100'
    };
    return variants[status] || '';
  };

  const activeBookings = bookings.filter(b => ['pending', 'approved'].includes(b.booking_status));
  const pastBookings = bookings.filter(b => ['completed', 'cancelled', 'rejected'].includes(b.booking_status));

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight mb-2">
            Welcome back, {user?.name}
          </h1>
          <p className="text-muted-foreground">Manage your bookings and profile</p>
        </div>

        <Tabs defaultValue="bookings" className="space-y-6">
          <TabsList>
            <TabsTrigger value="bookings" data-testid="tab-bookings">My Bookings</TabsTrigger>
            <TabsTrigger value="profile" data-testid="tab-profile">Profile</TabsTrigger>
          </TabsList>

          {/* Bookings Tab */}
          <TabsContent value="bookings" className="space-y-6">
            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                      <Car className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{bookings.length}</p>
                      <p className="text-muted-foreground text-sm">Total Bookings</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-yellow-500/10 flex items-center justify-center">
                      <Clock className="h-6 w-6 text-yellow-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{activeBookings.length}</p>
                      <p className="text-muted-foreground text-sm">Active Bookings</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center">
                      <CheckCircle className="h-6 w-6 text-green-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">
                        {bookings.filter(b => b.booking_status === 'completed').length}
                      </p>
                      <p className="text-muted-foreground text-sm">Completed</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Active Bookings */}
            {activeBookings.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Active Bookings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {activeBookings.map((booking) => (
                    <div 
                      key={booking.id} 
                      className="flex flex-col md:flex-row gap-4 p-4 border rounded-lg"
                      data-testid={`active-booking-${booking.id}`}
                    >
                      <img 
                        src={booking.car_image} 
                        alt={booking.car_name}
                        className="w-full md:w-40 h-28 object-cover rounded-md"
                      />
                      <div className="flex-1">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h3 className="font-bold">{booking.car_name}</h3>
                            <p className="text-sm text-muted-foreground">
                              Booking ID: {booking.id.slice(0, 8)}...
                            </p>
                          </div>
                          <Badge className={getStatusBadge(booking.booking_status)}>
                            {getStatusIcon(booking.booking_status)}
                            <span className="ml-1 capitalize">{booking.booking_status}</span>
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            {format(new Date(booking.start_date), 'MMM d')} - {format(new Date(booking.end_date), 'MMM d')}
                          </div>
                          <div className="flex items-center gap-1">
                            <MapPin className="h-4 w-4 text-muted-foreground" />
                            {booking.pickup_location}
                          </div>
                          <div className="font-medium text-primary">
                            ${booking.total_amount} ({booking.total_days} days)
                          </div>
                          <div>
                            <Badge variant="outline" className="capitalize">
                              {booking.payment_status}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <div className="flex md:flex-col gap-2">
                        {['pending', 'approved'].includes(booking.booking_status) && (
                          <Button 
                            variant="destructive" 
                            size="sm"
                            onClick={() => handleCancelBooking(booking.id)}
                            data-testid={`cancel-booking-${booking.id}`}
                          >
                            Cancel
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Past Bookings */}
            {pastBookings.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Past Bookings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {pastBookings.map((booking) => (
                    <div 
                      key={booking.id} 
                      className="flex flex-col md:flex-row gap-4 p-4 border rounded-lg opacity-75"
                      data-testid={`past-booking-${booking.id}`}
                    >
                      <img 
                        src={booking.car_image} 
                        alt={booking.car_name}
                        className="w-full md:w-32 h-20 object-cover rounded-md grayscale"
                      />
                      <div className="flex-1">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-medium">{booking.car_name}</h3>
                            <p className="text-sm text-muted-foreground">
                              {format(new Date(booking.start_date), 'MMM d, yyyy')}
                            </p>
                          </div>
                          <Badge className={getStatusBadge(booking.booking_status)}>
                            <span className="capitalize">{booking.booking_status}</span>
                          </Badge>
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {bookings.length === 0 && !loading && (
              <Card className="p-12 text-center">
                <Car className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No bookings yet</h3>
                <p className="text-muted-foreground mb-4">Start exploring our fleet and book your first car!</p>
                <Link to="/cars">
                  <Button data-testid="browse-cars-btn">Browse Cars</Button>
                </Link>
              </Card>
            )}
          </TabsContent>

          {/* Profile Tab */}
          <TabsContent value="profile">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Profile Information</CardTitle>
                  <CardDescription>Your account details</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label className="text-muted-foreground">Full Name</Label>
                    <p className="font-medium">{user?.name}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Email</Label>
                    <p className="font-medium">{user?.email}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Phone</Label>
                    <p className="font-medium">{user?.phone || 'Not provided'}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Account Type</Label>
                    <Badge className="capitalize">{user?.role}</Badge>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Driving License</CardTitle>
                  <CardDescription>Upload your driving license for verification</CardDescription>
                </CardHeader>
                <CardContent>
                  {user?.license_image ? (
                    <div className="space-y-4">
                      <div className="relative">
                        <img 
                          src={user.license_image} 
                          alt="Driving License"
                          className="w-full h-48 object-cover rounded-lg border"
                        />
                        <Badge className="absolute top-2 right-2 bg-green-500">
                          <CheckCircle className="h-3 w-3 mr-1" /> Uploaded
                        </Badge>
                      </div>
                      <Label htmlFor="license-reupload" className="cursor-pointer">
                        <div className="flex items-center justify-center gap-2 p-3 border border-dashed rounded-lg hover:bg-muted/50 transition-colors">
                          <Upload className="h-4 w-4" />
                          <span>Upload New License</span>
                        </div>
                        <Input 
                          id="license-reupload"
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleLicenseUpload}
                          disabled={uploading}
                        />
                      </Label>
                    </div>
                  ) : (
                    <Label htmlFor="license-upload" className="cursor-pointer">
                      <div className="flex flex-col items-center justify-center gap-4 p-8 border-2 border-dashed rounded-lg hover:bg-muted/50 transition-colors">
                        {uploading ? (
                          <Loader2 className="h-12 w-12 text-muted-foreground animate-spin" />
                        ) : (
                          <Upload className="h-12 w-12 text-muted-foreground" />
                        )}
                        <div className="text-center">
                          <p className="font-medium">
                            {uploading ? 'Uploading...' : 'Click to upload'}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            PNG, JPG up to 5MB
                          </p>
                        </div>
                      </div>
                      <Input 
                        id="license-upload"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleLicenseUpload}
                        disabled={uploading}
                        data-testid="license-upload"
                      />
                    </Label>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Dashboard;
