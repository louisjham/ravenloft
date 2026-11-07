import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, Billboard } from '@react-three/drei';
import * as THREE from 'three';
import { Condition } from '../../game/types';

interface ConditionVisualizer3DProps {
  conditions?: Condition[];
  baseRadius?: number;
}

/**
 * 3D Diegetic Condition Visualizer for Miniatures.
 * Renders physical status markers (Poison, Immobilize, Slow, etc.)
 * directly around the figure's plinth and as high-contrast diegetic badges.
 */
export const ConditionVisualizer3D: React.FC<ConditionVisualizer3DProps> = ({
  conditions = [],
  baseRadius = 0.4,
}) => {
  const poisonRingRef = useRef<THREE.Mesh>(null);
  const slowRingRef = useRef<THREE.Mesh>(null);
  const chainRingRef = useRef<THREE.Mesh>(null);

  const isPoisoned = conditions.some((c) => c.type === 'poisoned');
  const isImmobilized = conditions.some((c) => c.type === 'immobilized');
  const isSlowed = conditions.some((c) => c.type === 'slowed');
  const hasMummyRot = conditions.some((c) => c.type === 'mummy_rot');
  const isStunned = conditions.some((c) => c.type === 'stunned' || c.type === 'dazed');

  useFrame((_, delta) => {
    // 1. Poison Venom Ring: pulses and rotates
    if (poisonRingRef.current) {
      poisonRingRef.current.rotation.z += delta * 1.8;
      const mat = poisonRingRef.current.material as THREE.MeshBasicMaterial;
      if (mat) {
        mat.opacity = 0.65 + Math.sin(Date.now() * 0.006) * 0.25;
      }
    }

    // 2. Slow Frost Hexagon: slow lazy rotation
    if (slowRingRef.current) {
      slowRingRef.current.rotation.z -= delta * 0.4;
      const mat = slowRingRef.current.material as THREE.MeshBasicMaterial;
      if (mat) {
        mat.opacity = 0.6 + Math.sin(Date.now() * 0.003) * 0.2;
      }
    }

    // 3. Immobilized Iron Chains: slight rhythmic vibration
    if (chainRingRef.current) {
      chainRingRef.current.rotation.z = Math.sin(Date.now() * 0.008) * 0.04;
    }
  });

  if (conditions.length === 0) return null;

  return (
    <group position={[0, 0.03, 0]}>
      {/* ── 1. Poison Venom Aura Ring ────────────────────────────────────── */}
      {isPoisoned && (
        <group position={[0, 0.008, 0]}>
          <mesh ref={poisonRingRef} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[baseRadius * 0.95, baseRadius * 1.15, 24]} />
            <meshBasicMaterial
              color="#00e676"
              transparent
              opacity={0.8}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* ── 2. Slowed Frost Runes Ring ───────────────────────────────────── */}
      {isSlowed && (
        <group position={[0, 0.012, 0]}>
          <mesh ref={slowRingRef} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[baseRadius * 1.05, baseRadius * 1.25, 6]} />
            <meshBasicMaterial
              color="#00e5ff"
              transparent
              opacity={0.75}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* ── 3. Immobilized Iron Chains Binding ────────────────────────────── */}
      {isImmobilized && (
        <group position={[0, 0.02, 0]}>
          <mesh ref={chainRingRef} rotation={[-Math.PI / 2, 0, 0]}>
            <torusGeometry args={[baseRadius * 0.95, 0.035, 8, 20]} />
            <meshStandardMaterial
              color="#424242"
              roughness={0.7}
              metalness={0.8}
              emissive="#ff1744"
              emissiveIntensity={0.25}
            />
          </mesh>
        </group>
      )}

      {/* ── 4. Mummy Rot Necrotic Aura ──────────────────────────────────── */}
      {hasMummyRot && (
        <group position={[0, 0.006, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[baseRadius * 0.85, baseRadius * 1.08, 16]} />
            <meshBasicMaterial
              color="#ba68c8"
              transparent
              opacity={0.75}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* ── 5. Stunned / Dazed Amber Orbit ──────────────────────────────── */}
      {isStunned && (
        <group position={[0, 0.015, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[baseRadius * 1.15, baseRadius * 1.3, 16]} />
            <meshBasicMaterial
              color="#ffd600"
              transparent
              opacity={0.85}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* ── 6. Overhead Diegetic Status Badges ──────────────────────────── */}
      <Billboard position={[0, 1.05, 0]}>
        <group>
          {isPoisoned && (
            <group position={[-0.22, 0, 0]}>
              <mesh>
                <planeGeometry args={[0.22, 0.12]} />
                <meshBasicMaterial color="#003311" transparent opacity={0.85} />
              </mesh>
              <Text fontSize={0.065} color="#00e676" anchorX="center" anchorY="middle" fontWeight="bold">
                ☠ POIS
              </Text>
            </group>
          )}

          {isImmobilized && (
            <group position={[0, 0, 0]}>
              <mesh>
                <planeGeometry args={[0.22, 0.12]} />
                <meshBasicMaterial color="#331111" transparent opacity={0.85} />
              </mesh>
              <Text fontSize={0.065} color="#ff5252" anchorX="center" anchorY="middle" fontWeight="bold">
                ⛓ IMM
              </Text>
            </group>
          )}

          {isSlowed && (
            <group position={[0.22, 0, 0]}>
              <mesh>
                <planeGeometry args={[0.22, 0.12]} />
                <meshBasicMaterial color="#002233" transparent opacity={0.85} />
              </mesh>
              <Text fontSize={0.065} color="#40c4ff" anchorX="center" anchorY="middle" fontWeight="bold">
                ❄ SLOW
              </Text>
            </group>
          )}
        </group>
      </Billboard>
    </group>
  );
};
