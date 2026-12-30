#ifndef GLUON_STEAMPLAY_SETTINGS_H
#define GLUON_STEAMPLAY_SETTINGS_H
#include <stdbool.h>
#include <stdint.h>
#define GLUON_MAC32_ON  "__gluon_settings_mac32_on_v1"
#define GLUON_MAC32_OFF "__gluon_settings_mac32_off_v1"
#define GLUON_PRELOAD_ON  "__gluon_settings_preload_on_v1"
#define GLUON_PRELOAD_OFF "__gluon_settings_preload_off_v1"
#define GLUON_UPDATES_ON  "__gluon_settings_updates_on_v1"
#define GLUON_UPDATES_OFF "__gluon_settings_updates_off_v1"
#define GLUON_NOTCH_ON  "__gluon_settings_notch_on_v1"
#define GLUON_NOTCH_OFF "__gluon_settings_notch_off_v1"
bool gluon_settings_read_updates(void);
bool gluon_settings_read_notch(void);
bool gluon_settings_read_preload(void);
void gluon_settings_warmup(void);
bool gluon_settings_mac32(void);
bool gluon_settings_read_mac32(void);
bool gluon_settings_mac32_effective(void);
// A reserved appid-zero command is consumed before the Steam mapping writer.
// 0: ordinary mapping, 1: preference saved, -1: preference could not be saved.
int gluon_settings_command(uint32_t appid, const char *name);
// Reserved read-only launch query. 0: pass through, 1: bit set, -1: bit clear.
int gluon_launch_query(uint32_t appid, const char *name);
bool gluon_settings_auto_app(uint32_t appid);
#endif
