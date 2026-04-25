"use client";

import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox, MeshTransmissionMaterial, useScroll, Text, Instances, Instance } from "@react-three/drei";
import * as THREE from "three";

// ─── Shared Premium Materials ─────────────────────────────────────────────────
// Luxury Specs: roughness 0.55, metalness 0.35, clearcoat 0.2 (Industrial Metal)
const matteBlackProps = {
  color: "#0a0a0a",
  roughness: 0.45,
  metalness: 0.6,
  clearcoat: 0.3,
  clearcoatRoughness: 0.2,
};

const brushedAlumProps = {
  color: "#1a1a1a",
  roughness: 0.25,
  metalness: 1.0,
  clearcoat: 0.4,
};

const pcbProps = {
  color: "#050805",
  roughness: 0.9,
  metalness: 0.05,
};

// ─── Animated Fan ────────────────────────────────────────────────────────────
function Fan({ color = "#00f0ff", speed = 0.18, size = 0.34, hasGlow = true }: { color?: string; speed?: number, size?: number, hasGlow?: boolean }) {
  const bladeRef = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  
  useFrame(({ clock }) => {
    if (bladeRef.current) bladeRef.current.rotation.z += speed;
    
    // Luxury breathing: slow (0.8s cycle)
    if (hasGlow && glowRef.current) {
      const pulse = Math.sin(clock.elapsedTime * 0.8) * 0.15 + 0.85;
      (glowRef.current.material as THREE.MeshBasicMaterial).opacity = 0.3 * pulse;
    }
  });

  const housingRadius = size;
  const bladeLength = size * 0.9;

  return (
    <group>
      <mesh>
        <torusGeometry args={[housingRadius, 0.028, 12, 64]} />
        <meshPhysicalMaterial {...matteBlackProps} />
      </mesh>
      <mesh>
        <torusGeometry args={[housingRadius * 0.45, 0.012, 8, 32]} />
        <meshPhysicalMaterial {...brushedAlumProps} color="#111" />
      </mesh>
      <group ref={bladeRef}>
        {Array.from({ length: 9 }).map((_, i) => (
          <mesh key={i} rotation={[0, 0, (i * Math.PI * 2) / 9]}>
            <planeGeometry args={[housingRadius * 0.2, bladeLength]} />
            <meshPhysicalMaterial color="#111" roughness={0.4} metalness={0.6} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
      <mesh>
        <cylinderGeometry args={[housingRadius * 0.2, housingRadius * 0.2, 0.06, 32]} />
        <meshPhysicalMaterial {...brushedAlumProps} color="#0a0a0a" />
      </mesh>
      {hasGlow && (
        <>
          <mesh ref={glowRef} position={[0, 0, 0.015]}>
            <torusGeometry args={[housingRadius * 0.95, 0.015, 12, 64]} />
            <meshBasicMaterial color={color} transparent opacity={0.3} toneMapped={false} />
          </mesh>
          <pointLight color={color} intensity={1.0} distance={0.8} decay={2} position={[0, 0, 0.05]} />
        </>
      )}
    </group>
  );
}

// ─── AIO Liquid Cooler ────────────────────────────────────────────────────────
function AIOCooler() {
  const tube1Curve = useMemo(() => new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.28, 0.52, -0.15),
    new THREE.Vector3(-0.1, 0.9, 0.2),
    new THREE.Vector3(0, 1.25, -0.2)
  ), []);
  
  const tube2Curve = useMemo(() => new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.28, 0.52, -0.25),
    new THREE.Vector3(-0.3, 1.0, 0.2),
    new THREE.Vector3(-0.1, 1.25, -0.2)
  ), []);

  return (
    <group>
      <mesh>
        <tubeGeometry args={[tube1Curve, 64, 0.025, 12, false]} />
        <meshPhysicalMaterial color="#050505" roughness={0.8} metalness={0.1} clearcoat={0.1} />
      </mesh>
      <mesh>
        <tubeGeometry args={[tube2Curve, 64, 0.025, 12, false]} />
        <meshPhysicalMaterial color="#050505" roughness={0.8} metalness={0.1} clearcoat={0.1} />
      </mesh>

      <group position={[-0.28, 0.52, -0.2]}>
        <RoundedBox args={[0.52, 0.52, 0.1]} radius={0.03} smoothness={4}>
          <meshPhysicalMaterial {...matteBlackProps} />
        </RoundedBox>
        <mesh position={[0, 0, 0.052]}>
          <circleGeometry args={[0.18, 32]} />
          <meshBasicMaterial color="#000" />
        </mesh>
        <mesh position={[0, 0, 0.053]}>
          <ringGeometry args={[0.14, 0.16, 32]} />
          <meshBasicMaterial color="#00f0ff" toneMapped={false} />
        </mesh>
        <Text
          position={[0, 0, 0.054]}
          fontSize={0.08}
          font="https://fonts.gstatic.com/s/outfit/v11/QGYyz_MVcBeNP4NJtEtq.woff"
          color="#00f0ff"
          anchorX="center"
          anchorY="middle"
          material-toneMapped={false}
          letterSpacing={0.1}
        >
          PCFIX
        </Text>
        <pointLight color="#00f0ff" intensity={1.5} distance={0.6} decay={2} position={[0, 0, 0.1]} />
      </group>

      <group position={[0, 1.25, 0.1]}>
        <RoundedBox args={[1.8, 0.1, 0.7]} radius={0.01} smoothness={4}>
          <meshPhysicalMaterial {...matteBlackProps} />
        </RoundedBox>
        <group position={[-0.45, -0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <Fan color="#00f0ff" speed={0.18} size={0.3} hasGlow={true} />
        </group>
        <group position={[0.45, -0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <Fan color="#00f0ff" speed={0.2} size={0.3} hasGlow={true} />
        </group>
      </group>
    </group>
  );
}

// ─── Motherboard & Power Cables ──────────────────────────────────────────────
function Motherboard() {
  const atxCurve = useMemo(() => new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0.7, 0.3, -0.38),
    new THREE.Vector3(0.9, 0.3, -0.2),
    new THREE.Vector3(0.95, -0.2, -0.45)
  ), []);
  
  const cableMat = <meshPhysicalMaterial color="#050505" roughness={0.9} metalness={0.1} />;

  return (
    <group position={[0, 0, -0.42]}>
      <mesh>
        <planeGeometry args={[1.85, 2.35]} />
        <meshPhysicalMaterial {...pcbProps} />
      </mesh>
      <RoundedBox args={[0.3, 0.9, 0.1]} radius={0.01} position={[-0.8, 0.5, 0.05]}>
         <meshPhysicalMaterial {...brushedAlumProps} color="#151515" />
      </RoundedBox>
      <group position={[0.52, 0.45, 0.05]}>
        {[0, 0.12, 0.24, 0.36].map((x, i) => (
          <group key={i} position={[x, 0, 0]}>
            <mesh position={[0, 0, 0.02]}>
               <boxGeometry args={[0.03, 0.9, 0.08]} />
               <meshPhysicalMaterial color="#111" roughness={0.3} metalness={0.9} />
            </mesh>
            <mesh position={[0, 0, 0.065]}>
              <boxGeometry args={[0.025, 0.88, 0.015]} />
              <meshBasicMaterial color="#00f0ff" toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>
      {/* 24-pin ATX bundle */}
      {[-0.015, -0.005, 0.005, 0.015].map((z, i) => (
        <mesh key={`atx-${i}`} position={[0, 0, z]}>
           <tubeGeometry args={[atxCurve, 32, 0.007, 8, false]} />
           {cableMat}
        </mesh>
      ))}
    </group>
  );
}

// ─── Detailed GPU ────────────────────────────────────────────────────────────
function GPU() {
  const pulseRef = useRef<THREE.MeshBasicMaterial>(null);
  const gpuCurve = useMemo(() => new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0.58, -0.18, 0.25),
    new THREE.Vector3(0.8, -0.5, 0.4),
    new THREE.Vector3(0.9, -0.8, -0.35)
  ), []);

  useFrame(({ clock }) => {
    if (pulseRef.current) {
      const pulse = Math.sin(clock.elapsedTime * 0.6) * 0.2 + 0.8;
      pulseRef.current.opacity = 0.7 * pulse;
    }
  });

  return (
    <group position={[0.08, -0.3, -0.05]}>
      <RoundedBox args={[1.5, 0.04, 0.65]} radius={0.01} position={[0, 0.18, 0]}>
        <meshPhysicalMaterial {...brushedAlumProps} color="#111" />
      </RoundedBox>
      <Instances limit={60}>
        <planeGeometry args={[0.55, 0.22]} />
        <meshPhysicalMaterial color="#333" roughness={0.5} metalness={1} side={THREE.DoubleSide} />
        {Array.from({ length: 60 }).map((_, i) => (
          <Instance key={i} position={[-0.7 + i * 0.023, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]} />
        ))}
      </Instances>
      <RoundedBox args={[1.52, 0.06, 0.67]} radius={0.015} position={[0, -0.1, 0]}>
        <meshPhysicalMaterial {...matteBlackProps} />
      </RoundedBox>
      <mesh position={[0, 0.04, 0.335]}>
        <planeGeometry args={[1.52, 0.32]} />
        <meshPhysicalMaterial {...matteBlackProps} />
      </mesh>
      <Text
        position={[0, 0.04, 0.34]}
        fontSize={0.12}
        font="https://fonts.gstatic.com/s/outfit/v11/QGYyz_MVcBeNP4NJtEtq.woff"
        color="#00f0ff"
        anchorX="center"
        anchorY="middle"
        material-toneMapped={false}
        letterSpacing={0.1}
        fontWeight="bold"
      >
        PCFIX
      </Text>
      <mesh position={[0, -0.06, 0.34]}>
        <planeGeometry args={[1.2, 0.005]} />
        <meshBasicMaterial ref={pulseRef} color="#00f0ff" transparent toneMapped={false} />
      </mesh>
      {[-0.4, 0.4].map((x, i) => (
         <group key={i} position={[x, -0.14, 0]} rotation={[Math.PI/2, 0, 0]}>
            <Fan color="#00f0ff" speed={0.25} size={0.28} hasGlow={false} />
         </group>
      ))}
      {/* GPU PCIe power cable */}
      {[-0.01, 0, 0.01].map((z, i) => (
        <mesh key={`gpup-${i}`} position={[0, 0, z]}>
           <tubeGeometry args={[gpuCurve, 32, 0.007, 8, false]} />
           <meshPhysicalMaterial color="#050505" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

// ─── Chassis Frame & Front Mesh ───────────────────────────────────────────────
function Chassis() {
  return (
    <group>
      <RoundedBox args={[2.08, 2.75, 0.07]} radius={0.04} smoothness={6} position={[0, 0, -0.5]}>
        <meshPhysicalMaterial {...matteBlackProps} />
      </RoundedBox>
      <RoundedBox args={[2.08, 0.07, 1.08]} radius={0.04} smoothness={4} position={[0, 1.37, 0.04]}>
        <meshPhysicalMaterial {...matteBlackProps} />
      </RoundedBox>
      <RoundedBox args={[2.08, 0.3, 1.08]} radius={0.04} smoothness={4} position={[0, -1.25, 0.04]}>
        <meshPhysicalMaterial {...matteBlackProps} />
      </RoundedBox>
      <RoundedBox args={[0.07, 2.75, 1.08]} radius={0.03} smoothness={4} position={[-1.0, 0, 0.04]}>
        <meshPhysicalMaterial {...matteBlackProps} />
      </RoundedBox>
      <group position={[1.04, 0, 0.04]}>
        {/* Vertical Slats */}
        <Instances limit={22}>
          <boxGeometry args={[0.04, 2.55, 0.015]} />
          <meshPhysicalMaterial color="#050505" roughness={0.4} metalness={0.6} />
          {Array.from({ length: 22 }).map((_, i) => (
            <Instance key={i} position={[0, 0, -0.47 + i * 0.045]} />
          ))}
        </Instances>
      </group>
    </group>
  );
}

// ─── Tempered Glass Door ───────────────────────────────────────────────────────
function GlassDoor({ scrollProgress }: { scrollProgress: number }) {
  const doorRef = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!doorRef.current) return;
    let target = 0;
    if (scrollProgress >= 0.18 && scrollProgress <= 0.35) {
      target = -((scrollProgress - 0.18) / 0.17) * (Math.PI * 0.52);
    } else if (scrollProgress > 0.35) {
      target = -Math.PI * 0.52;
    }
    doorRef.current.rotation.y = THREE.MathUtils.lerp(doorRef.current.rotation.y, target, 0.04);
  });

  return (
    <group ref={doorRef} position={[1.0, 0, 0.58]}>
      <group position={[-1.04, 0, 0]}>
        <mesh position={[0, 0, -0.01]}>
          <boxGeometry args={[2.08, 2.75, 0.01]} />
          <meshPhysicalMaterial color="#010101" roughness={0.1} metalness={0.9} transparent opacity={0.8} />
        </mesh>
        <mesh position={[0, 0, 0.01]}>
          <boxGeometry args={[2.0, 2.67, 0.02]} />
          <MeshTransmissionMaterial
            backside samples={8} thickness={0.02} chromaticAberration={0.03}
            anisotropy={0.1} transmission={0.98} roughness={0.05} color="#a8d8ff"
            ior={1.5} clearcoat={1} clearcoatRoughness={0.1}
          />
        </mesh>
      </group>
    </group>
  );
}

// ─── Studio Floor Reflection ──────────────────────────────────────────────────
function StudioFloor() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.0, 0]} receiveShadow>
      <planeGeometry args={[50, 50]} />
      <meshPhysicalMaterial
        color="#010101"
        roughness={0.06}
        metalness={0.4}
        clearcoat={1.0}
        clearcoatRoughness={0.04}
        reflectivity={1}
      />
    </mesh>
  );
}

// ─── Main PC Component ────────────────────────────────────────────────────────
export default function RealisticPC() {
  const groupRef = useRef<THREE.Group>(null);
  const scroll = useScroll();

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.position.y = Math.sin(clock.elapsedTime * 0.25) * 0.03;
      if (scroll.offset < 0.08) {
        groupRef.current.rotation.y = THREE.MathUtils.lerp(
          groupRef.current.rotation.y,
          Math.sin(clock.elapsedTime * 0.12) * 0.04,
          0.02
        );
      } else {
        groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, 0, 0.04);
      }
    }
  });

  return (
    <group ref={groupRef} scale={2.2}>
      <StudioFloor />
      <Chassis />
      <Motherboard />
      <AIOCooler />
      <GPU />
      {[-0.75, 0, 0.75].map((y, i) => (
        <group key={`front-${i}`} position={[0.9, y, 0]} rotation={[0, Math.PI / 2, 0]}>
          <Fan color="#00f0ff" speed={0.15 + i * 0.02} size={0.34} hasGlow={true} />
        </group>
      ))}
      <group position={[-0.95, 0.7, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <Fan color="#0088ff" speed={0.16} size={0.34} hasGlow={true} />
      </group>
      <GlassDoor scrollProgress={scroll.offset} />
    </group>
  );
}
