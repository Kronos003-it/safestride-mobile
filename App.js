import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  ActivityIndicator, 
  Alert, 
  Dimensions, 
  TextInput, 
  Keyboard 
} from 'react-native';
import * as Location from 'expo-location';
import MapView, { Marker } from 'react-native-maps';

export default function App() {
  const [viewMode, setViewMode] = useState('report'); // 'report' or 'map'
  const [location, setLocation] = useState(null);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [category, setCategory] = useState(null);
  const [note, setNote] = useState(''); // New state for the text box!

  // ⚠️ TODO: REPLACE THIS IP WITH YOUR REAL ONE!
  // Run 'ipconfig getifaddr en0' in terminal to find it.
  const SERVER_URL = 'http://192.168.1.32:8080/api/hazards'; 

  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      let loc = await Location.getCurrentPositionAsync({});
      setLocation(loc);
    })();
  }, []);

  const fetchReports = async () => {
    try {
      const response = await fetch(SERVER_URL);
      const data = await response.json();
      setReports(data);
      setViewMode('map');
    } catch (error) {
      Alert.alert("Connection Error", "Couldn't load map data.");
    }
  };

  const sendReport = async () => {
    if (!location || !category) {
      Alert.alert("Missing Info", "Please select a category first.");
      return;
    }
    
    setLoading(true);
    Keyboard.dismiss(); // Hides keyboard so you can see the alert

    try {
      const response = await fetch(SERVER_URL, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json', 
          'X-Device-ID': 'user-device-real-id' 
        },
        body: JSON.stringify({
          description: note.trim() || "Report from App", // Sends your text!
          category: category,
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          timestamp: new Date().toISOString()
        }),
      });

      if (response.ok) {
        Alert.alert("Success", "Hazard reported anonymously!");
        setCategory(null);
        setNote(''); // Clear the text box
      } else {
        Alert.alert("Error", "Server rejected the report.");
      }
    } catch (e) { 
      Alert.alert("Error", "Check your IP address!"); 
    } finally { 
      setLoading(false); 
    }
  };

  // --- MAP SCREEN ---
  if (viewMode === 'map') {
    return (
      <View style={styles.container}>
        <MapView 
          style={styles.map} 
          initialRegion={{
            latitude: location?.coords.latitude || 35.77,
            longitude: location?.coords.longitude || -5.81,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          }}
        >
          {reports.map((report) => (
            <Marker 
              key={report.id}
              coordinate={{ latitude: report.latitude, longitude: report.longitude }}
              title={report.category}
              description={report.description} // Shows your note on the pin!
            />
          ))}
        </MapView>
        
        <TouchableOpacity style={styles.backButton} onPress={() => setViewMode('report')}>
          <Text style={styles.backText}>← BACK TO REPORT</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // --- REPORT SCREEN ---
  return (
    <View style={styles.container}>
      <Text style={styles.title}>SafeStride 🇲🇦</Text>
      
      <Text style={styles.subtitle}>1. Select Hazard Type</Text>
      <View style={styles.grid}>
        {['Lighting 💡', 'Harassment 📢', 'Traffic 🚗', 'Other ⚠️'].map((cat) => (
          <TouchableOpacity 
            key={cat}
            style={[styles.catButton, category === cat && styles.selected]} 
            onPress={() => setCategory(cat)}
          >
            <Text style={[styles.catText, category === cat && styles.selectedText]}>{cat}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.subtitle}>2. Add Details (Optional)</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g., 'Street light is broken'"
        value={note}
        onChangeText={setNote}
      />

      <TouchableOpacity 
        style={[styles.mainButton, !category && styles.disabledBtn]} 
        onPress={sendReport}
        disabled={loading || !category}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.mainText}>SUBMIT REPORT</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity style={styles.mapLink} onPress={fetchReports}>
        <Text style={styles.mapLinkText}>VIEW LIVE HAZARD MAP 📍</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', alignItems: 'center', justifyContent: 'center', padding: 20 },
  map: { width: Dimensions.get('window').width, height: Dimensions.get('window').height },
  title: { fontSize: 32, fontWeight: 'bold', color: '#2c3e50', marginBottom: 20 },
  subtitle: { fontSize: 16, fontWeight: '600', color: '#7f8c8d', marginBottom: 10, alignSelf: 'flex-start', marginLeft: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginBottom: 20 },
  catButton: { backgroundColor: 'white', padding: 15, borderRadius: 10, margin: 5, width: '40%', alignItems: 'center', elevation: 2 },
  selected: { backgroundColor: '#3498db', elevation: 5 },
  catText: { fontWeight: '600', color: '#333' },
  selectedText: { color: 'white' },
  input: { backgroundColor: 'white', width: '100%', padding: 15, borderRadius: 10, marginBottom: 30, elevation: 1 },
  mainButton: { backgroundColor: '#e74c3c', paddingVertical: 15, width: '100%', borderRadius: 30, alignItems: 'center', elevation: 3 },
  disabledBtn: { backgroundColor: '#bdc3c7' },
  mainText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  mapLink: { marginTop: 30 },
  mapLinkText: { color: '#3498db', fontWeight: 'bold', textDecorationLine: 'underline' },
  backButton: { position: 'absolute', bottom: 50, backgroundColor: 'rgba(0,0,0,0.8)', padding: 15, borderRadius: 25 },
  backText: { color: 'white', fontWeight: 'bold' }
});