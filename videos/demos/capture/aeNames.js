// After Effects' own display names and categories, put on the effects the preview's mock host implements (by match
// name). The mock names them after their match names ("Glo2") in a category "Mock"; in After Effects the list is
// app.effects itself. Used by the MOE Quick clips (search, My pie) only — the effect a clip applies is still the mock's.
module.exports = {
  'ADBE Gaussian Blur 2': ['Gaussian Blur', 'Blur & Sharpen'], 'ADBE Glo2': ['Glow', 'Stylize'], 'ADBE Drop Shadow': ['Drop Shadow', 'Perspective'],
  'ADBE Tint': ['Tint', 'Color Correction'], 'ADBE Fill': ['Fill', 'Generate'], 'ADBE Fractal Noise': ['Fractal Noise', 'Noise & Grain'],
  'ADBE Turbulent Displace': ['Turbulent Displace', 'Distort'], 'ADBE Linear Wipe': ['Linear Wipe', 'Transition'], 'ADBE Gradient Wipe': ['Gradient Wipe', 'Transition'],
  'ADBE Ramp': ['Gradient Ramp', 'Generate'], 'ADBE 4ColorGradient': ['4-Color Gradient', 'Generate'], 'ADBE Noise': ['Noise', 'Noise & Grain'],
  'ADBE Mosaic': ['Mosaic', 'Stylize'], 'ADBE Posterize Time': ['Posterize Time', 'Time'], 'ADBE Brightness & Contrast 2': ['Brightness & Contrast', 'Color Correction'],
  'ADBE Bevel Alpha': ['Bevel Alpha', 'Perspective'], 'ADBE Simple Choker': ['Simple Choker', 'Matte'], 'ADBE CHANNEL MIXER': ['Channel Mixer', 'Channel'],
  'ADBE Geometry2': ['Transform', 'Distort'], 'ADBE Optics Compensation': ['Optics Compensation', 'Distort'], 'ADBE KeyCleaner': ['Key Cleaner', 'Keying'],
  'ADBE Spill2': ['Advanced Spill Suppressor', 'Keying'], 'Keylight 906': ['Keylight (1.2)', 'Keying'],
  'ADBE Slider Control': ['Slider Control', 'Expression Controls'], 'ADBE Color Control': ['Color Control', 'Expression Controls'], 'ADBE Point Control': ['Point Control', 'Expression Controls'],
  'ADBE Point3D Control': ['3D Point Control', 'Expression Controls'], 'ADBE Angle Control': ['Angle Control', 'Expression Controls'], 'ADBE Layer Control': ['Layer Control', 'Expression Controls'],
  'ADBE Dropdown Control': ['Dropdown Menu Control', 'Expression Controls'], 'ADBE Checkbox Control': ['Checkbox Control', 'Expression Controls']
};
