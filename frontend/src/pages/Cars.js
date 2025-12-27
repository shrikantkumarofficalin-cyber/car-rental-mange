import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Slider } from '../components/ui/slider';
import { Badge } from '../components/ui/badge';
import { api } from '../lib/api';
import Navbar from '../components/Navbar';
import { Search, Users, Fuel, Settings2, MapPin, X, Filter } from 'lucide-react';

const Cars = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  
  // Filters
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [carType, setCarType] = useState(searchParams.get('car_type') || '');
  const [fuelType, setFuelType] = useState(searchParams.get('fuel_type') || '');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [priceRange, setPriceRange] = useState([0, 500]);

  const carTypes = ['SUV', 'Sedan', 'Hatchback', 'Luxury', 'Sports'];
  const fuelTypes = ['Petrol', 'Diesel', 'Electric', 'Hybrid'];
  const locations = ['New York', 'Los Angeles', 'San Francisco', 'Chicago', 'Miami', 'Las Vegas', 'Seattle', 'Boston'];

  useEffect(() => {
    loadCars();
  }, []);

  const loadCars = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (carType && carType !== 'all') params.car_type = carType;
      if (fuelType && fuelType !== 'all') params.fuel_type = fuelType;
      if (location && location !== 'all') params.location = location;
      if (priceRange[0] > 0) params.min_price = priceRange[0];
      if (priceRange[1] < 500) params.max_price = priceRange[1];
      
      const data = await api.getCars(params);
      setCars(data);
    } catch (error) {
      console.error('Error loading cars:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    loadCars();
  };

  const clearFilters = () => {
    setSearch('');
    setCarType('all');
    setFuelType('all');
    setLocation('all');
    setPriceRange([0, 500]);
    setSearchParams({});
  };

  const activeFilterCount = [search, carType === 'all' ? '' : carType, fuelType === 'all' ? '' : fuelType, location === 'all' ? '' : location].filter(Boolean).length + 
    (priceRange[0] > 0 || priceRange[1] < 500 ? 1 : 0);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-2">Our Fleet</h1>
          <p className="text-muted-foreground">Browse and book from our premium collection of vehicles</p>
        </div>

        {/* Search & Filters */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, brand, or model..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="pl-10"
                data-testid="search-input"
              />
            </div>
            <Button onClick={handleSearch} data-testid="apply-search">
              Search
            </Button>
            <Button 
              variant="outline" 
              onClick={() => setShowFilters(!showFilters)}
              className="sm:hidden"
            >
              <Filter className="h-4 w-4 mr-2" />
              Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
            </Button>
          </div>
          
          {/* Filter Row */}
          <div className={`grid grid-cols-1 sm:grid-cols-5 gap-4 ${showFilters ? 'block' : 'hidden sm:grid'}`}>
            <Select value={carType} onValueChange={setCarType}>
              <SelectTrigger data-testid="filter-car-type">
                <SelectValue placeholder="Car Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {carTypes.map(type => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={fuelType} onValueChange={setFuelType}>
              <SelectTrigger data-testid="filter-fuel-type">
                <SelectValue placeholder="Fuel Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Fuels</SelectItem>
                {fuelTypes.map(type => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={location} onValueChange={setLocation}>
              <SelectTrigger data-testid="filter-location">
                <SelectValue placeholder="Location" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                {locations.map(loc => (
                  <SelectItem key={loc} value={loc}>{loc}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground whitespace-nowrap">
                ${priceRange[0]} - ${priceRange[1]}
              </span>
              <Slider
                value={priceRange}
                onValueChange={setPriceRange}
                min={0}
                max={500}
                step={10}
                className="flex-1"
                data-testid="price-slider"
              />
            </div>
            
            <div className="flex gap-2">
              <Button onClick={handleSearch} className="flex-1" data-testid="apply-filters">
                Apply
              </Button>
              {activeFilterCount > 0 && (
                <Button variant="ghost" size="icon" onClick={clearFilters} data-testid="clear-filters">
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="mb-4">
          <p className="text-muted-foreground">
            {loading ? 'Loading...' : `${cars.length} vehicles found`}
          </p>
        </div>

        {/* Car Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <Card key={i} className="animate-pulse">
                <div className="h-56 bg-muted rounded-t-lg" />
                <CardContent className="p-5">
                  <div className="h-5 bg-muted rounded w-3/4 mb-3" />
                  <div className="h-4 bg-muted rounded w-1/2 mb-4" />
                  <div className="h-8 bg-muted rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : cars.length === 0 ? (
          <Card className="p-12 text-center">
            <p className="text-muted-foreground text-lg mb-4">No cars found matching your criteria</p>
            <Button onClick={clearFilters}>Clear Filters</Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {cars.map((car, i) => (
              <Link key={car.id} to={`/cars/${car.id}`}>
                <Card 
                  className="card-hover overflow-hidden group cursor-pointer h-full"
                  data-testid={`car-card-${i}`}
                >
                  <div className="relative h-56 overflow-hidden">
                    <img 
                      src={car.image_url} 
                      alt={car.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute top-3 left-3 flex gap-2">
                      <Badge variant="secondary" className="bg-background/90 backdrop-blur">
                        {car.car_type}
                      </Badge>
                    </div>
                    <div className="absolute top-3 right-3 bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm font-bold">
                      ${car.price_per_day}/day
                    </div>
                    {!car.available && (
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                        <Badge variant="destructive" className="text-lg">Not Available</Badge>
                      </div>
                    )}
                  </div>
                  <CardContent className="p-5">
                    <h3 className="font-bold text-xl mb-1">{car.brand} {car.model}</h3>
                    <p className="text-muted-foreground text-sm mb-3">{car.year}</p>
                    
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                      <span className="flex items-center gap-1">
                        <Users className="h-4 w-4" /> {car.seats}
                      </span>
                      <span className="flex items-center gap-1">
                        <Fuel className="h-4 w-4" /> {car.fuel_type}
                      </span>
                      <span className="flex items-center gap-1">
                        <Settings2 className="h-4 w-4" /> {car.transmission}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4" />
                      {car.location}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Cars;
