import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';

import '../api_client.dart';
import 'login_screen.dart';

class ClockScreen extends StatefulWidget {
  const ClockScreen({super.key});

  @override
  State<ClockScreen> createState() => _ClockScreenState();
}

class _ClockScreenState extends State<ClockScreen> {
  String status = '';

  Future<Position> _loc() async {
    var perm = await Geolocator.checkPermission();
    if (perm == LocationPermission.denied) {
      perm = await Geolocator.requestPermission();
    }
    if (perm == LocationPermission.deniedForever ||
        perm == LocationPermission.denied) {
      throw Exception('Location permission denied');
    }
    return Geolocator.getCurrentPosition();
  }

  Future<void> _send(String type) async {
    setState(() => status = 'Getting location…');
    try {
      final p = await _loc();
      setState(() => status = 'Sending…');
      await api.clock(
        eventType: type,
        lat: p.latitude,
        lng: p.longitude,
        accuracy: p.accuracy,
      );
      setState(() => status = 'OK — $type recorded');
    } catch (e) {
      setState(() => status = e.toString());
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Attendance'),
        actions: [
          IconButton(
            icon: const Icon(Icons.logout),
            onPressed: () async {
              await api.setToken(null);
              if (!context.mounted) return;
              Navigator.of(context).pushAndRemoveUntil(
                MaterialPageRoute<void>(
                  builder: (_) => const LoginScreen(),
                ),
                (_) => false,
              );
            },
          ),
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(status),
            const SizedBox(height: 16),
            FilledButton(
              onPressed: () => _send('clock_in'),
              child: const Text('Clock in'),
            ),
            const SizedBox(height: 8),
            FilledButton(
              onPressed: () => _send('clock_out'),
              child: const Text('Clock out'),
            ),
          ],
        ),
      ),
    );
  }
}
