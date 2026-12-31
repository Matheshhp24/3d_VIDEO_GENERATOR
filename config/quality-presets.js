export const QUALITY = {
  preview: { width: 540, height: 960, fps: 30, shadowMap: 1024, msaa: 2, ao: 0, dof: false, bloom: false, reflections: 0, motionBlur: 1, grain: false, detail: .45, bitrate: 3e6 },
  standard: { width: 1080, height: 1920, fps: 30, shadowMap: 4096, msaa: 4, ao: 16, dof: true, bloom: true, reflections: 512, motionBlur: 1, grain: true, detail: 1, bitrate: 14e6 },
  ultra: { width: 1080, height: 1920, fps: 30, shadowMap: 4096, msaa: 8, ao: 32, dof: true, bloom: true, reflections: 1024, motionBlur: 3, grain: true, detail: 1.6, bitrate: 24e6 },
};
