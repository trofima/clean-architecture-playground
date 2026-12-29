// Each Hyperfine invocation measures one process so we can alternate levels.
export function levelResults({measurements, sizes, runs}) {
  if (measurements.length !== sizes.length * runs * 2) throw new Error('Incomplete levels benchmark')
  return sizes.flatMap(count => ['unit', 'component'].map(level => {
    const samples = measurements.filter(m => m.count === count && m.level === level)
    const name = `React ${level} (${count})`
    if (samples.length !== runs || samples.some((m, i) => m.exit_code !== 0 || m.round !== i + 1))
      throw new Error('Invalid rounds for ' + name)

    function metric(key, unit) {
      const values = samples.map(m => {
        if (m[key].unit !== unit || !(m[key].value > 0)) throw new Error('Invalid ' + key)
        return m[key].value
      }).sort((a, b) => a - b)
      const mean = values.reduce((sum, v) => sum + v, 0) / runs
      const stddev = Math.sqrt(values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / (runs - 1))
      const median = (values[Math.floor((runs - 1) / 2)] + values[Math.floor(runs / 2)]) / 2
      return {unit, mean, stddev, median, q1: values[Math.floor(runs / 4)], q3: values[Math.floor(3 * runs / 4)]}
    }

    return {name, count, level, measurements: samples, summary: {
      time_wall_clock: metric('time_wall_clock', 'second'),
      memory_peak_resident: metric('memory_peak_resident', 'byte'),
    }}
  }))
}
