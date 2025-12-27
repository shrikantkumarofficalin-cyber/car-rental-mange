import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Calendar } from '../components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover';
import { format } from 'date-fns';
import { Car, Shield, Clock, MapPin, CalendarIcon, Search, Star, ChevronRight, Users, Fuel, Settings2 } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const Landing = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [featuredCars, setFeaturedCars] = useState([]);
  const [pickupDate, setPickupDate] = useState(null);
  const [returnDate, setReturnDate] = useState(null);
  const [location, setLocation] = useState('');
  const [carType, setCarType] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCars = async () => {
      try {
        await api.seedDatabase();
        const cars = await api.getCars({ available: true });
        setFeaturedCars(cars.slice(0, 4));
      } catch (error) {
        console.error('Error loading cars:', error);
      } finally {
        setLoading(false);
      }
    };
    loadCars();
  }, []);

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (location) params.set('location', location);
    if (carType) params.set('car_type', carType);
    navigate(`/cars?${params.toString()}`);
  };

  const carTypes = ['SUV', 'Sedan', 'Hatchback', 'Luxury', 'Sports'];
  const locations = ['New York', 'Los Angeles', 'San Francisco', 'Chicago', 'Miami', 'Las Vegas', 'Seattle', 'Boston'];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative h-[90vh] overflow-hidden">
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ 
            backgroundImage: `url('https://images.unsplash.com/photo-1751831306758-659fa6e808ce?w=1920&q=80')` 
          }}
        />
        <div className="absolute inset-0 hero-overlay" />
        
        <div className="relative z-10 container mx-auto px-6 h-full flex items-center">
          <div className="max-w-2xl">
            <p className="text-primary font-medium tracking-widest uppercase text-sm mb-4 animate-fade-in">
              Premium Car Rental
            </p>
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white tracking-tight leading-none mb-6 animate-fade-in stagger-1">
              Drive Your <br />
              <span className="text-primary">Dream Car</span> Today
            </h1>
            <p className="text-lg text-gray-300 mb-8 animate-fade-in stagger-2 leading-relaxed">
              Experience luxury and performance with our premium fleet. 
              Book in minutes, drive in style.
            </p>
            
            {/* Search Box */}
            <div className="glass rounded-lg p-6 animate-fade-in stagger-3" data-testid="search-box">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 block">
                    Location
                  </label>
                  <Select value={location} onValueChange={setLocation}>
                    <SelectTrigger data-testid="location-select">
                      <SelectValue placeholder="Select city" />
                    </SelectTrigger>
                    <SelectContent>
                      {locations.map(loc => (
                        <SelectItem key={loc} value={loc}>{loc}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 block">
                    Pick-up Date
                  </label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start text-left" data-testid="pickup-date">
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {pickupDate ? format(pickupDate, 'PPP') : 'Select date'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar mode="single" selected={pickupDate} onSelect={setPickupDate} />
                    </PopoverContent>
                  </Popover>
                </div>
                
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 block">
                    Car Type
                  </label>
                  <Select value={carType} onValueChange={setCarType}>
                    <SelectTrigger data-testid="car-type-select">
                      <SelectValue placeholder="Any type" />
                    </SelectTrigger>
                    <SelectContent>
                      {carTypes.map(type => (
                        <SelectItem key={type} value={type}>{type}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex items-end">
                  <Button 
                    className="w-full h-10 btn-press" 
                    onClick={handleSearch}
                    data-testid="search-cars-btn"
                  >
                    <Search className="mr-2 h-4 w-4" />
                    Search Cars
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-6">
          <div className="text-center mb-12">
            <p className="text-primary font-medium tracking-widest uppercase text-sm mb-2">Why Choose Us</p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              The Best Car Rental Experience
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: Shield, title: 'Fully Insured', desc: 'All our vehicles come with comprehensive insurance coverage.' },
              { icon: Clock, title: '24/7 Support', desc: 'Round the clock customer service for any assistance.' },
              { icon: MapPin, title: 'Multiple Locations', desc: 'Pick up and drop off at convenient locations nationwide.' }
            ].map((feature, i) => (
              <Card key={i} className="card-hover border-0 shadow-sm" data-testid={`feature-card-${i}`}>
                <CardContent className="p-8 text-center">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
                    <feature.icon className="h-8 w-8 text-primary" />
                  </div>
                  <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Cars Section */}
      <section className="py-20">
        <div className="container mx-auto px-6">
          <div className="flex justify-between items-end mb-12">
            <div>
              <p className="text-primary font-medium tracking-widest uppercase text-sm mb-2">Our Fleet</p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Featured Vehicles</h2>
            </div>
            <Link to="/cars">
              <Button variant="ghost" className="group" data-testid="view-all-cars-btn">
                View All 
                <ChevronRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
          </div>
          
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map(i => (
                <Card key={i} className="animate-pulse">
                  <div className="h-48 bg-muted rounded-t-lg" />
                  <CardContent className="p-4">
                    <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                    <div className="h-4 bg-muted rounded w-1/2" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredCars.map((car, i) => (
                <Link key={car.id} to={`/cars/${car.id}`}>
                  <Card 
                    className="card-hover overflow-hidden group cursor-pointer"
                    data-testid={`featured-car-${i}`}
                  >
                    <div className="relative h-48 overflow-hidden">
                      <img 
                        src={car.image_url} 
                        alt={car.name}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute top-3 right-3 bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm font-medium">
                        ${car.price_per_day}/day
                      </div>
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-bold text-lg mb-1">{car.brand} {car.model}</h3>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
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
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary text-primary-foreground">
        <div className="container mx-auto px-6 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-6">
            Ready to Hit the Road?
          </h2>
          <p className="text-lg opacity-90 mb-8 max-w-xl mx-auto">
            Join thousands of satisfied customers. Book your perfect car in minutes.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/cars">
              <Button size="lg" variant="secondary" className="btn-press" data-testid="browse-cars-cta">
                Browse All Cars
              </Button>
            </Link>
            {!isAuthenticated && (
              <Link to="/register">
                <Button size="lg" variant="outline" className="btn-press border-white text-white hover:bg-white hover:text-primary" data-testid="signup-cta">
                  Sign Up Now
                </Button>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 bg-muted/50">
        <div className="container mx-auto px-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-2">
              <Car className="h-8 w-8 text-primary" />
              <span className="text-2xl font-bold tracking-tight">Velocity</span>
            </div>
            <p className="text-muted-foreground text-sm">
              © 2024 Velocity Car Rental. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
