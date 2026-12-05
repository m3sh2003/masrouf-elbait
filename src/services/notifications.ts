import { LocalNotifications } from '@capacitor/local-notifications'
import { Capacitor } from '@capacitor/core'

export async function initializeNotifications(): Promise<void> {
  // Request permissions
  const perm = await LocalNotifications.requestPermissions()
  if (perm.display !== 'granted') {
    console.log('Notification permission not granted')
    return
  }

  // Cancel any existing notifications
  await LocalNotifications.cancel({ notifications: [{ id: 1 }] })

  // Schedule daily 9 PM reminder
  await scheduleDailyReminder()
}

export async function scheduleDailyReminder(): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    console.log('Local notifications only work on native platforms')
    return
  }

  try {
    // Calculate next 9 PM
    const now = new Date()
    const scheduledTime = new Date()
    scheduledTime.setHours(21, 0, 0, 0) // 9 PM
    
    // If it's already past 9 PM today, schedule for tomorrow
    if (scheduledTime <= now) {
      scheduledTime.setDate(scheduledTime.getDate() + 1)
    }

    await LocalNotifications.schedule({
      notifications: [
        {
          id: 1,
          title: 'مصروف البيت',
          body: 'هل سجّلتي مصاريف النهارده؟ 💰',
          schedule: {
            at: scheduledTime,
            repeats: true,
            every: 'day',
          },
          sound: 'default',
          smallIcon: 'ic_stat_icon',
          iconColor: '#0F766E',
        },
      ],
    })
    console.log('Daily reminder scheduled for 9 PM')
  } catch (error) {
    console.error('Failed to schedule notification:', error)
  }
}

export async function cancelDailyReminder(): Promise<void> {
  await LocalNotifications.cancel({ notifications: [{ id: 1 }] })
}

export async function checkNotificationPermission(): Promise<boolean> {
  const perm = await LocalNotifications.checkPermissions()
  return perm.display === 'granted'
}