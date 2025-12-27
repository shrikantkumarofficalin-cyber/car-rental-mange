import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { api } from '../../lib/api';
import AdminLayout from './AdminLayout';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Loader2, Search } from 'lucide-react';

const AdminCars = () => {
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCar, setEditingCar] = useState(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  
  const [formData, setFormData] = useState({
    name: '',
    brand: '',
    model: '',
    year: new Date().getFullYear(),
    car_type: 'Sedan',
    fuel_type: 'Petrol',
    transmission: 'Automatic',
    seats: 5,
    price_per_day: 0,
    location: '',
    image_url: '',
    features: [],
    available: true
  });

  const carTypes = ['SUV', 'Sedan', 'Hatchback', 'Luxury', 'Sports'];
  const fuelTypes = ['Petrol', 'Diesel', 'Electric', 'Hybrid'];
  const transmissions = ['Manual', 'Automatic'];
  const locations = ['New York', 'Los Angeles', 'San Francisco', 'Chicago', 'Miami', 'Las Vegas', 'Seattle', 'Boston'];

  useEffect(() => {
    loadCars();
  }, []);

  const loadCars = async () => {
    try {
      const data = await api.getCars();
      setCars(data);
    } catch (error) {
      console.error('Error loading cars:', error);
    } finally {
      setLoading(false);
    }
  };

  const openDialog = (car = null) => {
    if (car) {
      setEditingCar(car);
      setFormData({
        ...car,
        features: car.features || []
      });
    } else {
      setEditingCar(null);
      setFormData({
        name: '',
        brand: '',
        model: '',
        year: new Date().getFullYear(),
        car_type: 'Sedan',
        fuel_type: 'Petrol',
        transmission: 'Automatic',
        seats: 5,
        price_per_day: 0,
        location: '',
        image_url: '',
        features: [],
        available: true
      });
    }
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.brand || !formData.model || !formData.location || !formData.image_url) {
      toast.error('Please fill in all required fields');
      return;
    }

    setSaving(true);
    try {
      if (editingCar) {
        await api.updateCar(editingCar.id, formData);
        toast.success('Car updated successfully');
      } else {
        await api.createCar(formData);
        toast.success('Car added successfully');
      }
      setDialogOpen(false);
      loadCars();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save car');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (carId) => {
    if (!window.confirm('Are you sure you want to delete this car?')) return;
    
    try {
      await api.deleteCar(carId);
      toast.success('Car deleted successfully');
      loadCars();
    } catch (error) {
      toast.error('Failed to delete car');
    }
  };

  const filteredCars = cars.filter(car => 
    car.name.toLowerCase().includes(search.toLowerCase()) ||
    car.brand.toLowerCase().includes(search.toLowerCase()) ||
    car.model.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout>
      <div className="space-y-6" data-testid="admin-cars">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Cars</h1>
            <p className="text-muted-foreground">Manage your vehicle fleet</p>
          </div>
          <Button onClick={() => openDialog()} data-testid="add-car-btn">
            <Plus className="h-4 w-4 mr-2" />
            Add Car
          </Button>
        </div>

        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search cars..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
            data-testid="search-cars"
          />
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-8 text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Car</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Price/Day</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCars.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        No cars found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredCars.map((car) => (
                      <TableRow key={car.id} data-testid={`car-row-${car.id}`}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <img 
                              src={car.image_url} 
                              alt={car.name}
                              className="w-16 h-12 object-cover rounded"
                            />
                            <div>
                              <p className="font-medium">{car.brand} {car.model}</p>
                              <p className="text-sm text-muted-foreground">{car.year}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{car.car_type}</TableCell>
                        <TableCell>{car.location}</TableCell>
                        <TableCell>${car.price_per_day}</TableCell>
                        <TableCell>
                          <Badge variant={car.available ? 'default' : 'secondary'}>
                            {car.available ? 'Available' : 'Unavailable'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => openDialog(car)}
                            data-testid={`edit-car-${car.id}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => handleDelete(car.id)}
                            data-testid={`delete-car-${car.id}`}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Add/Edit Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingCar ? 'Edit Car' : 'Add New Car'}</DialogTitle>
            </DialogHeader>
            
            <div className="grid grid-cols-2 gap-4 py-4">
              <div className="space-y-2">
                <Label>Name *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. BMW X5"
                  data-testid="car-name-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Brand *</Label>
                <Input
                  value={formData.brand}
                  onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                  placeholder="e.g. BMW"
                  data-testid="car-brand-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Model *</Label>
                <Input
                  value={formData.model}
                  onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                  placeholder="e.g. X5 xDrive40i"
                  data-testid="car-model-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Year</Label>
                <Input
                  type="number"
                  value={formData.year}
                  onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                  data-testid="car-year-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Car Type</Label>
                <Select value={formData.car_type} onValueChange={(v) => setFormData({ ...formData, car_type: v })}>
                  <SelectTrigger data-testid="car-type-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {carTypes.map(type => (
                      <SelectItem key={type} value={type}>{type}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Fuel Type</Label>
                <Select value={formData.fuel_type} onValueChange={(v) => setFormData({ ...formData, fuel_type: v })}>
                  <SelectTrigger data-testid="car-fuel-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {fuelTypes.map(type => (
                      <SelectItem key={type} value={type}>{type}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Transmission</Label>
                <Select value={formData.transmission} onValueChange={(v) => setFormData({ ...formData, transmission: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {transmissions.map(type => (
                      <SelectItem key={type} value={type}>{type}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Seats</Label>
                <Input
                  type="number"
                  value={formData.seats}
                  onChange={(e) => setFormData({ ...formData, seats: parseInt(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>Price per Day ($) *</Label>
                <Input
                  type="number"
                  value={formData.price_per_day}
                  onChange={(e) => setFormData({ ...formData, price_per_day: parseFloat(e.target.value) })}
                  data-testid="car-price-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Location *</Label>
                <Select value={formData.location} onValueChange={(v) => setFormData({ ...formData, location: v })}>
                  <SelectTrigger data-testid="car-location-select">
                    <SelectValue placeholder="Select location" />
                  </SelectTrigger>
                  <SelectContent>
                    {locations.map(loc => (
                      <SelectItem key={loc} value={loc}>{loc}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2 space-y-2">
                <Label>Image URL *</Label>
                <Input
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  placeholder="https://..."
                  data-testid="car-image-input"
                />
              </div>
              <div className="col-span-2 space-y-2">
                <Label>Features (comma-separated)</Label>
                <Input
                  value={formData.features.join(', ')}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    features: e.target.value.split(',').map(f => f.trim()).filter(Boolean)
                  })}
                  placeholder="GPS, Bluetooth, Leather Seats"
                />
              </div>
              <div className="col-span-2 flex items-center gap-2">
                <input
                  type="checkbox"
                  id="available"
                  checked={formData.available}
                  onChange={(e) => setFormData({ ...formData, available: e.target.checked })}
                  className="h-4 w-4"
                />
                <Label htmlFor="available">Available for booking</Label>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSubmit} disabled={saving} data-testid="save-car-btn">
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                {editingCar ? 'Update' : 'Add'} Car
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default AdminCars;
